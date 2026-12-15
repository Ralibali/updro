# Project implementation rules

- Keep pending offer-revision RPC contracts narrowly typed in their calling module and validate responses at runtime; never edit generated database types to imply an unapplied migration exists.