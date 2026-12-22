from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: str = "Citizen"
    phone: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str
    user_id: int


class EmergencyCreate(BaseModel):
    category: str
    description: str = Field(min_length=10)
    location: str = Field(min_length=2)
    latitude: float | None = None
    longitude: float | None = None
    people_affected: int = Field(default=1, ge=1)
    required_resources: str
    contact: str
    priority: str = "Medium"


class ResourceCreate(BaseModel):
    name: str
    category: str
    description: str | None = None
    address: str | None = None
    latitude: float
    longitude: float
    status: str = "Pending"
    available_capacity: int = 0
    contact_phone: str | None = None
    demo: bool = True


class AvailabilityUpdate(BaseModel):
    status: str
    capacity: int = Field(ge=0)
    note: str | None = None
