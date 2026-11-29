import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, quote
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "extension-stats.json"
EXTENSIONS = [
    ("Yalsify", "milkjfkemfcabnobbbobmimndgbfgmcp", "CWS_PUBLISHER_YALSIFY"),
    ("Smartschool Mod", "ljckdkmlkanjmldpecjahangpfnpaldh", "CWS_PUBLISHER_MOD"),
    ("PuntKlik", "gidgeobfhgfbofcidaaolchabbibcbbj", "CWS_PUBLISHER_PUNTKLIK"),
]


def fetch_json(url, data=None, headers=None):
    request = Request(url, data=data, headers=headers or {})
    try:
        with urlopen(request, timeout=30) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        raise RuntimeError(f"De winkel-API gaf fout {error.code} terug.") from None
    except URLError as error:
        raise RuntimeError("De winkel-API is tijdelijk niet bereikbaar.") from None


def get_access_token():
    required = ("CWS_CLIENT_ID", "CWS_CLIENT_SECRET", "CWS_REFRESH_TOKEN")
    missing = [name for name in required if not os.environ.get(name)]
    if missing:
        raise RuntimeError("GitHub Actions mist een of meer Chrome Web Store-geheimen.")

    form = urlencode(
        {
            "client_id": os.environ["CWS_CLIENT_ID"],
            "client_secret": os.environ["CWS_CLIENT_SECRET"],
            "refresh_token": os.environ["CWS_REFRESH_TOKEN"],
            "grant_type": "refresh_token",
        }
    ).encode("utf-8")
    response = fetch_json(
        "https://oauth2.googleapis.com/token",
        data=form,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    token = response.get("access_token")
    if not token:
        raise RuntimeError("Google gaf geen toegangstoken voor de winkelcijfers.")
    return token


def get_last_week_users(token, item_id, publisher_id):
    end = datetime.now(timezone.utc).date() - timedelta(days=1)
    start = end - timedelta(days=13)
    params = [
        ("metrics", "users-7d"),
        ("timeSpec.firstDate.year", str(start.year)),
        ("timeSpec.firstDate.month", str(start.month)),
        ("timeSpec.firstDate.day", str(start.day)),
        ("timeSpec.lastDate.year", str(end.year)),
        ("timeSpec.lastDate.month", str(end.month)),
        ("timeSpec.lastDate.day", str(end.day)),
    ]
    endpoint = (
        "https://chromewebstore.googleapis.com/v2/publishers/"
        f"{quote(publisher_id, safe='')}/items/{item_id}:queryMetrics?{urlencode(params)}"
    )
    response = fetch_json(endpoint, headers={"Authorization": f"Bearer {token}"})
    rows = response.get("metricRows", [])
    values = []
    for row in rows:
        date_parts = row.get("date", {})
        try:
            metric_date = datetime(
                int(date_parts["year"]),
                int(date_parts["month"]),
                int(date_parts["day"]),
            ).date()
        except (KeyError, TypeError, ValueError):
            continue
        for metric in row.get("metricValues", []):
            if metric.get("metric") == "users-7d":
                values.append((metric_date, int(metric["value"])))

    if not values:
        raise RuntimeError(f"Geen gebruikerscijfers ontvangen voor extensie {item_id}.")
    metric_date, count = max(values, key=lambda item: item[0])
    return count, metric_date.isoformat()


def main():
    token = get_access_token()
    extensions = []
    for name, item_id, publisher_secret in EXTENSIONS:
        publisher_id = os.environ.get(publisher_secret)
        if not publisher_id:
            raise RuntimeError(f"GitHub Actions mist geheim {publisher_secret}.")
        users, data_date = get_last_week_users(token, item_id, publisher_id)
        extensions.append(
            {"name": name, "users": users, "dataDate": data_date}
        )

    result = {
        "totalUsers": sum(extension["users"] for extension in extensions),
        "metric": "users-7d",
        "syncedAt": datetime.now(timezone.utc).isoformat(),
        "extensions": extensions,
    }
    OUTPUT.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print("Daily extension usage figures updated.")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, ValueError, KeyError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
