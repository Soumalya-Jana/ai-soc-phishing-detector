from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# ==========================================
# 1. AUTH SCHEMAS
# ==========================================
class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=100)

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# 2. SCAN SCHEMAS
# ==========================================
class URLScanRequest(BaseModel):
    url: str

class MessageScanRequest(BaseModel):
    text: str

class ScanResponse(BaseModel):
    id: int
    user_id: Optional[int]
    type: str
    target: str
    result: str
    score: float
    details: Dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# 3. THREAT INTEL SCHEMAS
# ==========================================
class FlaggedURLResponse(BaseModel):
    id: int
    url: str
    reason: str
    flagged_by: str
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# 4. USER REPORT SCHEMAS
# ==========================================
class ReportCreate(BaseModel):
    url: str
    user_comment: Optional[str] = None

class ReportResponse(BaseModel):
    id: int
    user_id: Optional[int]
    url: str
    user_comment: Optional[str]
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# 5. DASHBOARD STATS SCHEMAS
# ==========================================
class ThreatTrendPoint(BaseModel):
    date: str
    scans: int
    threats: int

class RiskDistribution(BaseModel):
    name: str
    value: int

class DashboardStats(BaseModel):
    total_scans: int
    threats_detected: int
    suspicious_detected: int
    safe_scans: int
    threat_ratio: float
    recent_activity: List[ScanResponse]
    trends: List[ThreatTrendPoint]
    risk_distribution: List[RiskDistribution]
