import json
import subprocess
import sys
from functools import cache
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "data" / "places.json"
IMAGE_PROBE_BYTES = 64 * 1024


def read_image_header(address):
    url = urlsplit(address)
    if url.scheme in {"http", "https"}:
        if not url.hostname or url.username is not None:
            raise ValueError("인증 정보가 없는 올바른 HTTP(S) 주소를 입력해 주세요.")
        request = Request(address, headers={"Accept": "image/*", "User-Agent": "weekend-places-check/1.0"})
        with urlopen(request, timeout=8) as response:
            content_type = response.headers.get_content_type()
            if not (content_type.startswith("image/") or content_type == "application/octet-stream"):
                raise ValueError(f"서버가 이미지 대신 {content_type}을(를) 반환했습니다.")
            return response.read(IMAGE_PROBE_BYTES)

    if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
        raise ValueError("HTTP(S) 주소 또는 저장소 내 상대 경로를 입력해 주세요.")

    path = (ROOT / unquote(url.path)).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError("이미지 경로가 저장소 밖을 가리킵니다.")
    if not path.is_file():
        raise ValueError("이미지 파일을 찾을 수 없습니다.")
    with path.open("rb") as image:
        return image.read(IMAGE_PROBE_BYTES)


@cache
def image_error(address):
    try:
        header = read_image_header(address)
        mime_type = subprocess.run(
            ["file", "--brief", "--mime-type", "-"],
            input=header,
            capture_output=True,
            check=True,
        ).stdout.decode("ascii").strip()
        if not mime_type.startswith("image/"):
            return f"응답 내용이 이미지가 아닙니다 ({mime_type})."
    except HTTPError as error:
        return f"이미지 요청이 HTTP {error.code}로 실패했습니다."
    except URLError as error:
        return f"이미지 주소에 연결하지 못했습니다 ({error.reason})."
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        return str(error)
    return None


def validate_places(data):
    if not isinstance(data, dict) or not isinstance(data.get("places"), list):
        return ["places는 배열이어야 합니다."]

    errors = []
    for index, place in enumerate(data["places"]):
        prefix = f"places[{index}]"
        if not isinstance(place, dict):
            errors.append(f"{prefix}: 장소는 객체여야 합니다.")
            continue

        for field in ("region", "name", "desc"):
            value = place.get(field)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{prefix}.{field}: 비어 있지 않은 문자열이 필요합니다.")

        if not isinstance(place.get("indoor"), bool):
            errors.append(f"{prefix}.indoor: true 또는 false가 필요합니다.")

        address = place.get("image")
        if not isinstance(address, str) or not address.strip():
            errors.append(f"{prefix}.image: 이미지 주소가 필요합니다.")
        else:
            reason = image_error(address)
            if reason:
                errors.append(f"{prefix}.image: {reason}")
    return errors


def main():
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        print(f"data/places.json: {error}", file=sys.stderr)
        return 1

    errors = validate_places(data)
    if errors:
        for error in errors:
            print(f"data/places.json {error}", file=sys.stderr)
        print(f"여행지 데이터 검사 실패 ({len(errors)}건)", file=sys.stderr)
        return 1

    print(f"여행지 {len(data['places'])}곳의 필수 항목과 이미지 검사를 통과했습니다.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
