from typing import Annotated
from pydantic import AfterValidator

print("Schema import log")


def normalize(value):
    print("Schema validation log")
    return value.upper()


schema = Annotated[str, AfterValidator(normalize)]
