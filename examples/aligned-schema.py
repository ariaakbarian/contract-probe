from pydantic import BaseModel, ConfigDict


class schema(BaseModel):
    model_config = ConfigDict(strict=True)
    enabled: bool
    count: int
