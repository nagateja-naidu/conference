
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from services import room_service
from app.websocket.connection_manager import manager

router = APIRouter()


@router.websocket("/ws/rooms/{room_id}")
async def room_websocket(websocket: WebSocket, room_id: str):

    token = websocket.query_params.get("token")

    print(f"WS DEBUG: Incoming connection for room {room_id}")

    session = room_service.validate_connection_token(token, room_id)

    if session is None:
        print("WS DEBUG: Invalid or missing connection token")

        await websocket.close(
            code=1008,
            reason="Invalid connection token"
        )
        return

    role = session["role"]

    print(
        f"WS DEBUG: Token validated successfully "
        f"for {role} in room {room_id}"
    )

    try:
        participant_id = await manager.connect(
            room_id,
            websocket,
            role
        )

        print(
            f"WS DEBUG: {role} connected "
            f"with participant ID {participant_id}"
        )

        await websocket.send_json({
            "type": "you",
            "participant_id": participant_id
        })

        while True:

            message = await websocket.receive_json()
            message_type = message.get("type")

            print(
                f"WS DEBUG: Received {message_type} "
                f"from {participant_id}"
            )

            # Heartbeat
            if message_type == "ping":

                await websocket.send_json({
                    "type": "pong"
                })

            # Host-only participant controls
            elif message_type in [
                "mute-participant",
                "remove-participant"
            ]:

                if role != "host":
                    await websocket.send_json({
                        "type": "control-error",
                        "message": "Only the host can perform this action."
                    })
                    continue

                target_id = message.get("target_id")

                if not target_id:
                    await websocket.send_json({
                        "type": "control-error",
                        "message": "Participant ID is required."
                    })
                    continue

                if target_id == participant_id:
                    await websocket.send_json({
                        "type": "control-error",
                        "message": "Host cannot target themselves."
                    })
                    continue

                if message_type == "mute-participant":

                    success = await manager.mute_participant(
                        room_id,
                        target_id
                    )

                    print(
                        f"WS DEBUG: Mute result for "
                        f"{target_id}: {success}"
                    )

                    await websocket.send_json({
                        "type": "control-result",
                        "action": "mute",
                        "success": success
                    })

                elif message_type == "remove-participant":

                    success = await manager.remove_participant(
                        room_id,
                        target_id
                    )

                    print(
                        f"WS DEBUG: Remove result for "
                        f"{target_id}: {success}"
                    )

                    await websocket.send_json({
                        "type": "control-result",
                        "action": "remove",
                        "success": success
                    })

            # WebRTC signaling and chat
            elif message_type in [
                "offer",
                "answer",
                "ice-candidate",
                "ready",
                "chat",
                "translation"
            ]:

                await manager.send_to_other_participants(
                    room_id,
                    websocket,
                    message
                )

            else:

                print(
                    f"WS DEBUG: Unsupported message type: "
                    f"{message_type}"
                )

    except WebSocketDisconnect:

        print(
            f"WS DEBUG: {role} disconnected "
            f"from room {room_id}"
        )

    except Exception as error:

        print(
            f"WS ERROR: Room {room_id}: {error}"
        )

    finally:

        await manager.disconnect(
            room_id,
            websocket
        )

        print(
            f"WS DEBUG: Disconnected participant "
            f"from room {room_id}"
        )
