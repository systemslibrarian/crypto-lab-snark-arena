def build_input(oracle) -> dict:
    info = oracle.info()
    r = int(info["r"])      # the size of the field: every value is a whole number from 0 to r - 1
    a = int(info["a"])      # this game's public input a, which is not a bit
    out = int(info["out"])  # the output that the weak relation must claim: 0 or 1
    print("a   =", a)
    print("out =", out)

    # TODO: choose b so that the weak relation accepts (a, b, out).
    # The weak relation checks one equation in the field:  out = a + b - 2*a*b  (mod r)
    # For now b is 0, so the equation does not hold.
    b = 0

    # Return the whole assignment. Every value is decimal text, because the numbers are too
    # large to send as Python int values.
    return {"a": str(a), "b": str(b), "out": str(out)}
