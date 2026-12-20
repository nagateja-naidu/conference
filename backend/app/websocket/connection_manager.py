
from fastapi import WebSocket


class ConnectionManager:

    def __init__(self):
        self.active_connections = {}
        self.participant_counters = {}

    async def connect(self, room_id, websocket, role):
        await websocket.accept()

        if room_id not in self.active_connections:
            self.active_connections[room_id] = {}
            self.participant_counters[room_id] = 0

        participant_id = str(id(websocket))

        if role == "host":
            display_name = "Host"
        else:
            self.participant_counters[room_id] += 1
            display_name = (
                f"Participant {self.participant_counters[room_id]}"
            )

        self.active_connections[room_id][websocket] = {
            "id": participant_id,
            "name": display_name,
            "role": role
        }

        await self.broadcast_participants(room_id)

        return participant_id

    async def disconnect(self, room_id, websocket):

        if room_id not in self.active_connections:
            return

        connections = self.active_connections[room_id]

        connections.pop(websocket, None)

        if not connections:
            del self.active_connections[room_id]
            self.participant_counters.pop(room_id, None)
        else:
            await self.broadcast_participants(room_id)

    async def broadcast_participants(self, room_id):

        connections = self.active_connections.get(room_id, {})

        participants = list(connections.values())

        message = {
            "type": "participants",
            "participants": participants
        }

        disconnected = []

        for websocket in list(connections.keys()):
            try:
                await websocket.send_json(message)

            except Exception as error:
                print(f"Participant broadcast failed: {error}")
                disconnected.append(websocket)

        for websocket in disconnected:
            connections.pop(websocket, None)

        if room_id in self.active_connections:

            if not connections:
                del self.active_connections[room_id]
                self.participant_counters.pop(room_id, None)

            elif disconnected:
                await self.broadcast_participants(room_id)

    async def send_to_other_participants(
        self, room_id, sender, message
    ):

        connections = self.active_connections.get(room_id, {})

        sender_info = connections.get(sender)

        if sender_info is None:
            return

        message_to_send = {
            **message,
            "sender_id": sender_info["id"]
        }

        disconnected = []

        for websocket in list(connections.keys()):

            if websocket is sender:
                continue

            try:
                await websocket.send_json(message_to_send)

            except Exception as error:
                print(f"Message forwarding failed: {error}")
                disconnected.append(websocket)

        for websocket in disconnected:
            connections.pop(websocket, None)

        if disconnected and connections:
            await self.broadcast_participants(room_id)

    async def mute_participant(self, room_id, target_id):

        connections = self.active_connections.get(room_id, {})

        for websocket, info in list(connections.items()):

            if info["id"] == target_id and info["role"] != "host":

                try:
                    await websocket.send_json({
                        "type": "force-mute",
                        "message": "The host has muted your microphone."
                    })

                    return True

                except Exception as error:
                    print(f"Could not mute participant: {error}")
                    return False

        return False

    async def remove_participant(self, room_id, target_id):

        connections = self.active_connections.get(room_id, {})

        target_websocket = None

        # Find the requested participant.
        for websocket, info in list(connections.items()):

            if (
                info["id"] == target_id
                and info["role"] != "host"
            ):
                target_websocket = websocket
                break

        if target_websocket is None:
            print(f"Participant {target_id} not found.")
            return False

        try:
            # Notify the participant before disconnecting.
            await target_websocket.send_json({
                "type": "removed",
                "message": "The host removed you from the meeting."
            })

        except Exception as error:
            print(f"Could not notify participant: {error}")

        # Remove participant from the active connection list.
        connections.pop(target_websocket, None)

        # Update the participant list for everyone remaining.
        await self.broadcast_participants(room_id)

        # Close only the removed participant's connection.
        try:
            await target_websocket.close(
                code=4001,
                reason="Removed by host"
            )

        except Exception as error:
            print(f"Could not close participant connection: {error}")

        print(
            f"Participant {target_id} removed from room {room_id}"
        )

        return True


manager = ConnectionManager()
