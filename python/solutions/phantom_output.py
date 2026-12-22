def build_input(oracle) -> dict:
    info = oracle.info()
    r = int(info["r"])
    a = int(info["a"])
    out = int(info["out"])

    # The weak relation checks only  out = a + b - 2ab  (mod r).
    # Write it as  out = a + b(1 - 2a). For a fixed a this equation is linear in b,
    # so b = (out - a) / (1 - 2a). Division in the field means multiplying by the
    # inverse modulo r, and pow(x, -1, r) computes that inverse.
    # The game never gives a = 1/2, where 1 - 2a would be 0.
    b = (out - a) * pow(1 - 2 * a, -1, r) % r

    # a is not a bit, so XOR is not defined here: the intended computation has no output.
    # The weak relation still accepts out, a phantom output. The repaired relation also
    # checks a(a - 1) = 0 and b(b - 1) = 0, so it rejects the same assignment.
    return {"a": str(a), "b": str(b), "out": str(out)}
