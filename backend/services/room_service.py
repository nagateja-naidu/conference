
import secrets
import string
import hashlib
import hmac
from datetime import datetime, timezone

from models import db_models


# Stores active connection tokens in memory
connection_sessions = {}


def generate_room_id():
    return secrets.token_hex(5).upper()


def generate_room_password():
    characters = string.ascii_letters + string.digits
    return ''.join(secrets.choice(characters) for _ in range(8))


def generate_connection_token():
    return secrets.token_urlsafe(32)


def register_connection(room_id, role):
    token = generate_connection_token()

    connection_sessions[token] = {
        "room_id": room_id,
        "role": role
    }

    print(f"WS DEBUG: Registered {role} token for room {room_id}")

    return token


def validate_connection_token(token, room_id):
    if not token:
        print("WS DEBUG: Token is missing")
        return None

    session = connection_sessions.get(token)

    if session is None:
        print("WS DEBUG: Token not found in connection_sessions")
        print("WS DEBUG: Available token count:", len(connection_sessions))
        return None

    if session["room_id"] != room_id:
        print("WS DEBUG: Room ID mismatch")
        return None

    room = db_models.get_room(room_id)

    if room is None:
        print("WS DEBUG: Room not found in database")
        return None

    if room["status"] != "active":
        print("WS DEBUG: Room is not active:", room["status"])
        return None

    print(
        f"WS DEBUG: Token validated successfully "
        f"for {session['role']} in room {room_id}"
    )

    return session


def hash_password(password):
    salt = secrets.token_bytes(16)

    password_hash = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1
    )

    return salt.hex() + ":" + password_hash.hex()


def verify_password(password, stored_hash):
    try:
        salt_hex, hash_hex = stored_hash.split(":")

        salt = bytes.fromhex(salt_hex)
        original_hash = bytes.fromhex(hash_hex)

        new_hash = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=2**14,
            r=8,
            p=1
        )

        return hmac.compare_digest(new_hash, original_hash)

    except (ValueError, TypeError):
        return False


def create_new_room(title):
    room_id = generate_room_id()
    password = generate_room_password()
    password_hash = hash_password(password)

    created_at = datetime.now(timezone.utc).isoformat()

    db_models.create_room(
        room_id,
        password_hash,
        title,
        created_at
    )

    connection_token = register_connection(room_id, "host")

    return {
        "room_id": room_id,
        "password": password,
        "title": title,
        "created_at": created_at,
        "connection_token": connection_token
    }


def join_existing_room(room_id, password):
    room = db_models.get_room(room_id)

    if room is None or room["status"] != "active":
        return None

    if not verify_password(password, room["password_hash"]):
        return None

    connection_token = register_connection(
        room_id,
        "participant"
    )

    return {
        "room_id": room["room_id"],
        "title": room["title"],
        "connection_token": connection_token
    }


def end_existing_room(room_id):
    room = db_models.get_room(room_id)

    if room is None:
        return False

    db_models.end_room(room_id)

    tokens_to_remove = [
        token
        for token, session in connection_sessions.items()
        if session["room_id"] == room_id
    ]

    for token in tokens_to_remove:
        del connection_sessions[token]

    return True
