"""EPPO ETL: download -> transform -> load.

Run from apps/api:
    uv run python -m etl.eppo.run              all three steps
    uv run python -m etl.eppo.run --no-extract  no API calls: load the committed CSVs
                                                 (re-transforms first if a raw cache exists)
    uv run python -m etl.eppo.run --refresh     download everything again
    uv run python -m etl.eppo.run --no-load     update the CSVs only, leave the database alone

Needs the migration supabase/migrations/20261218150000_eppo_integration.sql.
"""

import argparse

from app.clients.eppo import EppoClient
from etl.eppo.extract import extract
from etl.eppo.load import load
from etl.eppo.transform import has_raw_data, transform


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--no-extract", action="store_true", help="use the cached raw files")
    parser.add_argument("--refresh", action="store_true", help="ignore the cache, download again")
    parser.add_argument("--no-load", action="store_true", help="skip the database step")
    args = parser.parse_args()

    if not args.no_extract:
        print("-> Extract (EPPO API)")
        with EppoClient.from_settings() as client:
            extract(client, refresh=args.refresh)
    if has_raw_data():
        print("-> Transform")
        transform()
    else:
        print("-> Transform skipped (no raw cache), using data/eppo/*.csv")
    if not args.no_load:
        print("-> Load")
        load()
    print("Done.")


if __name__ == "__main__":
    main()
