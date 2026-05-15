"""App configuration — loaded from environment or defaults."""

import os

class Settings:
    APP_NAME: str = "2D-RCE Image Encryption API"
    VERSION:  str = "1.0.0"
    DEBUG:    bool = os.getenv("DEBUG", "false").lower() == "true"

    # File upload
    MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "20"))
    ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "bmp", "tiff", "webp"}

    # Paths
    STATIC_DIR:    str = "app/static"
    UPLOADS_DIR:   str = "app/static/uploads"
    ENCRYPTED_DIR: str = "app/static/encrypted"
    DECRYPTED_DIR: str = "app/static/decrypted"
    REPORTS_DIR:   str = "app/static/reports"


settings = Settings()
