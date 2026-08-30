import argparse
import os
import sqlite3
import sys
from datetime import datetime

from dotenv import load_dotenv
from pymongo import MongoClient


PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SQLITE_PATH = os.path.join(PROJECT_ROOT, 'database.db')

COLLECTIONS = {
    'members': {
        'bool_fields': [],
        'int_fields': ['id'],
        'datetime_fields': ['created_at']
    },
    'contacts': {
        'bool_fields': ['replied'],
        'int_fields': ['id'],
        'datetime_fields': ['created_at']
    },
    'events': {
        'bool_fields': ['is_active'],
        'int_fields': ['id', 'participants_count'],
        'datetime_fields': ['created_at']
    },
    'team_members': {
        'bool_fields': ['is_active'],
        'int_fields': ['id', 'display_order'],
        'datetime_fields': []
    }
}


def parse_args():
    parser = argparse.ArgumentParser(description='Migrate CML SQLite data to MongoDB Atlas.')
    parser.add_argument(
        '--sqlite-path',
        default=os.environ.get('SQLITE_DB_PATH', DEFAULT_SQLITE_PATH),
        help='Path to the existing SQLite database.db file.'
    )
    parser.add_argument(
        '--drop-existing',
        action='store_true',
        help='Drop the target MongoDB collections before migration.'
    )
    return parser.parse_args()


def get_mongo_database():
    """Connect to MongoDB Atlas using environment variables only."""
    load_dotenv(os.path.join(PROJECT_ROOT, '.env'))
    mongodb_uri = os.environ.get('MONGODB_URI')
    database_name = os.environ.get('MONGODB_DB_NAME', 'cml')

    if not mongodb_uri:
        raise RuntimeError('MONGODB_URI is missing. Add it to .env before running migration.')

    client = MongoClient(mongodb_uri, serverSelectionTimeoutMS=10000)
    client.admin.command('ping')
    return client.get_default_database(default=database_name)


def sqlite_rows(connection, table_name):
    """Read all rows from one SQLite table as dictionaries."""
    cursor = connection.execute(f'SELECT * FROM {table_name}')
    return [dict(row) for row in cursor.fetchall()]


def parse_datetime(value):
    """Convert SQLite timestamp strings to MongoDB datetime values when possible."""
    if not value:
        return datetime.utcnow()
    if isinstance(value, datetime):
        return value

    for fmt in ('%Y-%m-%d %H:%M:%S', '%Y-%m-%dT%H:%M:%S', '%Y-%m-%d'):
        try:
            return datetime.strptime(str(value), fmt)
        except ValueError:
            continue
    return value


def normalize_document(row, spec):
    """Normalize SQLite values into MongoDB-friendly document values."""
    document = dict(row)

    for field in spec['bool_fields']:
        if field in document:
            document[field] = bool(document[field])

    for field in spec['int_fields']:
        if field in document and document[field] is not None:
            document[field] = int(document[field])

    for field in spec['datetime_fields']:
        if field in document:
            document[field] = parse_datetime(document[field])

    return document


def migrate_collection(sqlite_connection, mongo_db, collection_name, spec):
    """Copy one SQLite table into one MongoDB collection and verify the count."""
    rows = sqlite_rows(sqlite_connection, collection_name)
    collection = mongo_db[collection_name]

    max_id = 0
    for row in rows:
        document = normalize_document(row, spec)
        max_id = max(max_id, int(document.get('id', 0) or 0))
        collection.replace_one({'id': document['id']}, document, upsert=True)

    migrated_count = collection.count_documents({'id': {'$in': [row['id'] for row in rows]}}) if rows else 0
    if migrated_count != len(rows):
        raise RuntimeError(
            f'{collection_name}: expected {len(rows)} records, found {migrated_count} after migration'
        )

    mongo_db.counters.update_one(
        {'_id': collection_name},
        {'$set': {'seq': max_id}},
        upsert=True
    )

    return len(rows), max_id


def main():
    args = parse_args()
    if not os.path.exists(args.sqlite_path):
        raise FileNotFoundError(f'SQLite database not found: {args.sqlite_path}')

    mongo_db = get_mongo_database()

    with sqlite3.connect(args.sqlite_path) as sqlite_connection:
        sqlite_connection.row_factory = sqlite3.Row

        if args.drop_existing:
            for collection_name in COLLECTIONS:
                mongo_db[collection_name].drop()
            mongo_db.counters.delete_many({'_id': {'$in': list(COLLECTIONS)}})

        print('Migrating SQLite data to MongoDB...')
        for collection_name, spec in COLLECTIONS.items():
            count, max_id = migrate_collection(sqlite_connection, mongo_db, collection_name, spec)
            print(f'- {collection_name}: {count} records copied, counter set to {max_id}')

    print('Migration verified successfully.')


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f'Migration failed: {exc}', file=sys.stderr)
        sys.exit(1)
