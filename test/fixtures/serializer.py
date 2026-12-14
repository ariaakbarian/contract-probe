from pydantic import BaseModel, field_serializer

calls = 0


class schema(BaseModel):
    value: int

    @field_serializer("value")
    def serialize_value(self, value):
        global calls
        calls += 1
        return calls
