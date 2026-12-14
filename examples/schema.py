from pydantic import BaseModel


class schema(BaseModel):
    enabled: bool
    count: int
