
from pydantic import BaseModel, Field


class CreateRoomRequest(BaseModel):
    title: str = Field(
        default="New Meeting",
        min_length=1,
        max_length=100
    )


class CreateRoomResponse(BaseModel):
    room_id: str
    password: str
    title: str
    created_at: str
    connection_token: str


class JoinRoomRequest(BaseModel):
    password: str = Field(min_length=1)


class JoinRoomResponse(BaseModel):
    message: str
    room_id: str
    title: str
    connection_token: str


class EndRoomResponse(BaseModel):
    message: str
    room_id: str
