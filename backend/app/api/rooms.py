
from fastapi import APIRouter, HTTPException, status

from models.schemas import (
    CreateRoomRequest,
    CreateRoomResponse,
    JoinRoomRequest,
    JoinRoomResponse,
    EndRoomResponse
)

from services import room_service

router = APIRouter(prefix="/api/rooms", tags=["Rooms"])


@router.post(
    "",
    response_model=CreateRoomResponse,
    status_code=status.HTTP_201_CREATED
)
def create_room(request: CreateRoomRequest):
    try:
        room = room_service.create_new_room(request.title)
        return room
    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not create room: {str(error)}"
        )


@router.post("/{room_id}/join", response_model=JoinRoomResponse)
def join_room(room_id: str, request: JoinRoomRequest):
    room = room_service.join_existing_room(
        room_id,
        request.password
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid room ID or password, or meeting has ended"
        )

    return {
        "message": "Successfully joined the meeting",
        "room_id": room["room_id"],
        "title": room["title"],
        "connection_token": room["connection_token"]
    }


@router.post("/{room_id}/end", response_model=EndRoomResponse)
def end_room(room_id: str):
    ended = room_service.end_existing_room(room_id)

    if not ended:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )

    return {
        "message": "Meeting ended successfully",
        "room_id": room_id
    }
