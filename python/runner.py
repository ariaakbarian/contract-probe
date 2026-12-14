"""Run an actual user-provided Pydantic schema over a JSON input batch."""
import contextlib
import importlib.util
import json
from pathlib import Path
import sys

from pydantic import TypeAdapter, ValidationError


def main():
    schema_path = Path(sys.argv[1]).resolve()
    sys.path.insert(0, str(schema_path.parent))
    spec = importlib.util.spec_from_file_location("contract_probe_user_schema", schema_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load Python schema file: {schema_path}")
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    # Keep user prints out of the machine-readable response.
    with contextlib.redirect_stdout(sys.stderr):
        spec.loader.exec_module(module)
        adapter = TypeAdapter(getattr(module, sys.argv[2]))
    payload = json.load(sys.stdin)
    results = []
    with contextlib.redirect_stdout(sys.stderr):
        for item in payload["inputs"]:
            try:
                value = adapter.validate_json(json.dumps(item, ensure_ascii=True, allow_nan=False))
            except ValidationError as error:
                results.append({"success": False, "errors": json.loads(error.json(include_url=False))})
            else:
                # Serialize exactly once so stateful serializers cannot produce
                # different values between a preflight check and the result.
                serialized = adapter.dump_python(value, mode="json")
                json.dumps(serialized, allow_nan=False)
                results.append({"success": True, "value": serialized})
    json.dump({"results": results}, sys.stdout, ensure_ascii=True, allow_nan=False)


if __name__ == "__main__":
    main()
