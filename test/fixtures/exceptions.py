from typing import Annotated
from pydantic import AfterValidator


def fail(value):
    raise TypeError("Custom validator implementation failed")


schema = Annotated[int, AfterValidator(fail)]
