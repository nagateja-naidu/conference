
from database.connection import get_db_connection


def create_room(room_id, password_hash, title, created_at):
    connection = get_db_connection()

    connection.execute(
        """
        INSERT INTO rooms (room_id, password_hash, title, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (room_id, password_hash, title, created_at)
    )

    connection.commit()
    connection.close()


def get_room(room_id):
    connection = get_db_connection()

    room = connection.execute(
        "SELECT * FROM rooms WHERE room_id = ?",
        (room_id,)
    ).fetchone()

    connection.close()
    return room


def end_room(room_id):
    connection = get_db_connection()

    connection.execute(
        "UPDATE rooms SET status = 'ended' WHERE room_id = ?",
        (room_id,)
    )

    connection.commit()
    connection.close()


def get_all_rooms():
    connection = get_db_connection()

    rooms = connection.execute(
        "SELECT * FROM rooms ORDER BY id DESC"
    ).fetchall()

    connection.close()
    return rooms
