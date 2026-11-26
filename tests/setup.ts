process.env.NODE_ENV = "test";

process.env.DATABASE_URL ??=
  "postgresql://test:test@localhost:5432/resolve_ai_test";

process.env.ML_SERVICE_URL ??= "http://localhost:8000";
process.env.ML_SERVICE_TIMEOUT_MS ??= "5000";
