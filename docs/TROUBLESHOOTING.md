# Troubleshooting

- **`/api/health` shows `database: error`:** Ensure `docker compose up -d postgres` is running and `backend/.env` matches `DB_HOST`, `DB_USER`, and `DB_PASSWORD`.
- **AWS overview shows `AccessDeniedException` on `us-east-1`:** Your AWS Organization SCP may restrict activity to `ap-south-1`. Switch the region dropdown in the top bar back to `ap-south-1`.
- **Frontend shows `401 Unauthorized`:** Sign out and sign back in to refresh your JWT token (tokens expire after 24 hours).
