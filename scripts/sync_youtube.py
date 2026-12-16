
#!/usr/bin/env python3
"""Sync KalimeroTR public YouTube data into data/youtube.json."""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from datetime import datetime, timezone, timedelta
from pathlib import Path

CHANNEL_ID = "UCz7EwgaWNFo_UhhfRgrFXvQ"

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "youtube.json"

API_ROOT = "https://www.googleapis.com/youtube/v3"
RSS_URL = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"

TR_MONTHS = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
]


def utc_now():
    return datetime.now(timezone.utc)


def iso_now():
    return utc_now().isoformat(timespec="seconds").replace("+00:00", "Z")


def http_json(url):
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "KalimeroTR-YouTube-Sync/1.0"}
    )
    with urllib.request.urlopen(request, timeout=25) as response:
        return json.loads(response.read().decode("utf-8"))


def youtube_api(resource, params):
    key = os.environ.get("YOUTUBE_API_KEY", "").strip()

    if not key:
        raise RuntimeError("YOUTUBE_API_KEY GitHub Actions secret tanımlı değil")

    query = dict(params)
    query["key"] = key

    return http_json(
        f"{API_ROOT}/{resource}?{urllib.parse.urlencode(query)}"
    )


def duration_seconds(value):
    match = re.fullmatch(
        r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?",
        value or ""
    )

    if not match:
        return 0

    hours, minutes, seconds = (
        int(x or 0) for x in match.groups()
    )

    return hours * 3600 + minutes * 60 + seconds


def format_duration(total):
    if total <= 0:
        return ""

    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)

    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def format_date(iso_date):
    try:
        dt = datetime.fromisoformat(
            iso_date.replace("Z", "+00:00")
        )

        return f"{dt.day} {TR_MONTHS[dt.month - 1]} {dt.year}"

    except Exception:
        return ""


def view_label(value):
    return f"{value:,}".replace(",", ".") + " görüntülenme"


def normalize_video(
    video_id,
    title,
    description,
    published,
    channel_name="KalimeroTR",
    duration="",
    views=0,
    tags=None
):
    date_part = published[:10] if published else ""

    duration_num = (
        duration_seconds(duration)
        if duration.startswith("PT")
        else 0
    )

    short_marker = "#shorts" in f"{title} {description}".lower()

    is_short = short_marker or (0 < duration_num <= 60)

    return {
        "id": video_id,
        "videoInput": f"https://www.youtube.com/watch?v={video_id}",
        "url": f"https://www.youtube.com/watch?v={video_id}",
        "title": title,
        "uploadDate": date_part,
        "publishedAt": published,
        "dateLabel": format_date(published),
        "duration": format_duration(duration_num),
        "category": "",
        "isShort": is_short,
        "description": (
            description or "KalimeroTR kanalında yayınlanan video."
        ).strip()[:260],
        "channelName": channel_name,
        "views": view_label(views) if views else "",
        "tags": " ".join(tags or []) or (
            "#shorts" if is_short else ""
        )
    }


def parse_rss():
    request = urllib.request.Request(
        RSS_URL,
        headers={"User-Agent": "KalimeroTR-YouTube-Sync/1.0"}
    )

    with urllib.request.urlopen(request, timeout=25) as response:
        root = ET.fromstring(response.read())

    ns = {
        "atom": "http://www.w3.org/2005/Atom",
        "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/",
    }

    videos = []

    for entry in root.findall("atom:entry", ns):
        video_id = entry.findtext(
            "yt:videoId", default="", namespaces=ns
        )

        title = entry.findtext(
            "atom:title", default="", namespaces=ns
        )

        published = entry.findtext(
            "atom:published", default="", namespaces=ns
        )

        author = entry.findtext(
            "atom:author/atom:name",
            default="KalimeroTR",
            namespaces=ns
        )

        description = entry.findtext(
            "media:group/media:description",
            default="",
            namespaces=ns
        )

        if video_id and title:
            videos.append(
                normalize_video(
                    video_id,
                    title,
                    description,
                    published,
                    author
                )
            )

    return videos


def get_api_channel_and_uploads():
    response = youtube_api("channels", {
        "part": "snippet,statistics,contentDetails,brandingSettings",
        "id": CHANNEL_ID,
        "maxResults": 1,
    })

    items = response.get("items") or []

    if not items:
        raise RuntimeError(
            f"YouTube API bu kanal kimliğini bulamadı: {CHANNEL_ID}"
        )

    channel = items[0]

    stats = channel.get("statistics", {})
    snippet = channel.get("snippet", {})
    images = snippet.get("thumbnails", {})

    avatar = (
        images.get("high")
        or images.get("medium")
        or images.get("default")
        or {}
    ).get("url", "")

    banner = channel.get(
        "brandingSettings", {}
    ).get("image", {}).get("bannerExternalUrl", "")

    count = (
        None
        if stats.get("hiddenSubscriberCount")
        else int(stats.get("subscriberCount") or 0)
    )

    metadata = {
        "title": snippet.get("title", "KalimeroTR"),
        "avatarUrl": avatar,
        "bannerUrl": banner,
    }

    uploads_id = channel.get(
        "contentDetails", {}
    ).get("relatedPlaylists", {}).get("uploads")

    if not uploads_id:
        raise RuntimeError(
            "Kanalın uploads oynatma listesi bulunamadı"
        )

    playlist = youtube_api("playlistItems", {
        "part": "snippet,contentDetails",
        "playlistId": uploads_id,
        "maxResults": 50,
    })

    ids = []

    for item in playlist.get("items", []):
        video_id = (
            item.get("contentDetails", {}).get("videoId")
            or item.get("snippet", {}).get(
                "resourceId", {}
            ).get("videoId")
        )

        if video_id:
            ids.append(video_id)

    if not ids:
        return {
            "metadata": metadata,
            "subscriberCount": count
        }, []

    details = youtube_api("videos", {
        "part": "snippet,contentDetails,statistics",
        "id": ",".join(ids[:50]),
        "maxResults": 50,
    })

    videos = []

    for item in details.get("items", []):
        sn = item.get("snippet", {})
        cd = item.get("contentDetails", {})
        st = item.get("statistics", {})

        videos.append(
            normalize_video(
                item.get("id", ""),
                sn.get("title", ""),
                sn.get("description", ""),
                sn.get("publishedAt", ""),
                sn.get("channelTitle", "KalimeroTR"),
                cd.get("duration", ""),
                int(st.get("viewCount") or 0),
                sn.get("tags", []),
            )
        )

    videos.sort(
        key=lambda x: x.get("publishedAt", ""),
        reverse=True
    )

    return {
        "metadata": metadata,
        "subscriberCount": count
    }, videos


def search_guest_videos(old_data):
    last = old_data.get("lastGuestSearchAt")

    if last:
        try:
            previous = datetime.fromisoformat(
                last.replace("Z", "+00:00")
            )

            if utc_now() - previous < timedelta(hours=23):
                return None, None

        except Exception:
            pass

    result = youtube_api("search", {
        "part": "snippet",
        "q": "@KalimeroTR",
        "type": "video",
        "order": "date",
        "maxResults": 50,
        "regionCode": "TR",
        "relevanceLanguage": "tr",
    })

    raw = []

    for item in result.get("items", []):
        sn = item.get("snippet", {})
        video_id = item.get("id", {}).get("videoId")

        title = sn.get("title", "")
        description = sn.get("description", "")

        if (
            not video_id
            or sn.get("channelId") == CHANNEL_ID
            or "@kalimerotr" not in f"{title} {description}".lower()
        ):
            continue

        raw.append({
            "id": video_id,
            "snippet": sn
        })

    details_by_id = {}

    if raw:
        details = youtube_api("videos", {
            "part": "contentDetails,statistics",
            "id": ",".join(x["id"] for x in raw[:50]),
            "maxResults": 50,
        })

        details_by_id = {
            v["id"]: v
            for v in details.get("items", [])
        }

    guests = []

    for entry in raw:
        video_id = entry["id"]
        sn = entry["snippet"]

        detail = details_by_id.get(video_id, {})

        cd = detail.get("contentDetails", {})
        st = detail.get("statistics", {})

        item = normalize_video(
            video_id,
            sn.get("title", ""),
            sn.get("description", ""),
            sn.get("publishedAt", ""),
            sn.get("channelTitle", "YouTube kanalı"),
            cd.get("duration", ""),
            int(st.get("viewCount") or 0),
        )

        item["isShort"] = False
        item["description"] = (
            sn.get("description", "") or "Konuk olduğun video."
        )[:260]

        guests.append(item)

    guests.sort(
        key=lambda x: x.get("publishedAt", ""),
        reverse=True
    )

    return guests[:25], iso_now()


def main():
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)

    try:
        old = json.loads(
            DATA_FILE.read_text(encoding="utf-8")
        )

    except Exception:
        old = {
            "schemaVersion": 1,
            "channelId": CHANNEL_ID,
            "videos": [],
            "shorts": [],
            "guestVideos": [],
            "errors": {}
        }

    if old.get("channelId") not in (None, CHANNEL_ID):
        raise RuntimeError(
            "Mevcut youtube.json başka bir kanal kimliği içeriyor"
        )

    data = {
        **old,
        "schemaVersion": 1,
        "channelId": CHANNEL_ID,
        "channelTitle": old.get("channelTitle") or "KalimeroTR",
        "channel": old.get("channel") or {
            "avatarUrl": "",
            "bannerUrl": ""
        },
        "videos": old.get("videos") or [],
        "shorts": old.get("shorts") or [],
        "guestVideos": old.get("guestVideos") or [],
        "errors": {},
    }

    successful_feed = False
    api_key = os.environ.get("YOUTUBE_API_KEY", "").strip()

    if api_key:
        try:
            channel_info, api_videos = get_api_channel_and_uploads()

            data["channelTitle"] = (
                channel_info["metadata"].get("title") or "KalimeroTR"
            )

            data["channel"] = {
                "avatarUrl": channel_info["metadata"].get("avatarUrl", ""),
                "bannerUrl": channel_info["metadata"].get("bannerUrl", ""),
            }

            count = channel_info.get("subscriberCount")

            if count is not None and count > 0:
                data["subscriberCount"] = count

            elif count is None:
                data["subscriberCount"] = None
                data["errors"]["subscriberCount"] = (
                    "Kanal abone sayısını herkese açık göstermiyor."
                )

            else:
                data["errors"]["subscriberCount"] = (
                    "YouTube API geçerli abone sayısı döndürmedi."
                )

            data["videos"] = [
                v for v in api_videos if not v["isShort"]
            ][:30]

            data["shorts"] = [
                v for v in api_videos if v["isShort"]
            ][:30]

            successful_feed = True

        except Exception as exc:
            data["errors"]["api"] = str(exc)[:300]
            print(
                f"YouTube Data API warning: {exc}",
                file=sys.stderr
            )

    else:
        data["errors"]["subscriberCount"] = (
            "YOUTUBE_API_KEY GitHub Actions secret tanımlı değil."
        )

    if not successful_feed:
        try:
            feed_videos = parse_rss()

            if feed_videos:
                data["videos"] = [
                    v for v in feed_videos if not v["isShort"]
                ][:15]

                data["shorts"] = [
                    v for v in feed_videos if v["isShort"]
                ][:15]

                successful_feed = True

        except Exception as exc:
            data["errors"]["videos"] = (
                f"YouTube RSS alınamadı: {str(exc)[:200]}"
            )

            print(
                f"YouTube RSS warning: {exc}",
                file=sys.stderr
            )

    if api_key:
        try:
            guests, searched_at = search_guest_videos(old)

            if guests is not None:
                merged = {
                    v.get("id"): v
                    for v in guests
                    if v.get("id")
                }

                for item in data.get("guestVideos", []):
                    if (
                        item.get("id")
                        and item["id"] not in merged
                    ):
                        merged[item["id"]] = item

                data["guestVideos"] = sorted(
                    merged.values(),
                    key=lambda x: x.get(
                        "publishedAt",
                        x.get("uploadDate", "")
                    ),
                    reverse=True
                )[:40]

                data["lastGuestSearchAt"] = searched_at

        except Exception as exc:
            data["errors"]["guestVideos"] = (
                f"Konuk video araması yapılamadı: {str(exc)[:200]}"
            )

            print(
                f"Guest search warning: {exc}",
                file=sys.stderr
            )

    if successful_feed:
        data["updatedAt"] = iso_now()

    elif not data.get("updatedAt"):
        data["updatedAt"] = None

    DATA_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )

    print(
        "KalimeroTR sync complete. "
        f"videos={len(data.get('videos', []))}, "
        f"shorts={len(data.get('shorts', []))}, "
        f"guests={len(data.get('guestVideos', []))}, "
        f"subscriberCount={data.get('subscriberCount')}"
    )

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
