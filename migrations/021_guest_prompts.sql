CREATE TABLE guest_prompt_usage (
  network_key text PRIMARY KEY,
  used integer NOT NULL CHECK (used BETWEEN 0 AND 3)
);
