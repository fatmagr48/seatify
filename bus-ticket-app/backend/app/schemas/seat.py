from pydantic import BaseModel
from typing import Optional

class SeatResponse(BaseModel):
    id: Optional[int] = None # No longer mapping to a DB id
    seat_number: str
    is_reserved: bool
    status: str # "reserved" or "empty"
    trip_id: int
    # Herkese açık uç nokta: yolcunun adı ve kullanıcı numarası bilerek yok.
    # Cinsiyet, 2+1 yan koltuk kuralını göstermek için gerekli.
    gender: Optional[str] = None

    class Config:
        from_attributes = True
