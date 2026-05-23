import datetime
import logging
from typing import List, Optional
import cv2
import numpy as np
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func

# Local modules
from . import models, schemas, auth
from .database import get_db, engine
from .services.scan_service import scan_url, scan_message

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(
    title="CyberSec AI Phishing Detection API",
    description="Production-level API for scanning URLs, scam messages, and QR codes using Machine Learning and Threat Intelligence.",
    version="1.0.0"
)

# Configure CORS Middleware
# Allows Chrome Extensions (chrome-extension://*) and the Vite local dashboard (http://localhost:5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify extension ID and dashboard domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure tables are created (fallback safety check)
models.Base.metadata.create_all(bind=engine)


# ==========================================
# 1. AUTHENTICATION ENDPOINTS
# ==========================================
@app.post("/auth/register", response_model=schemas.UserResponse, tags=["Authentication"])
def register(user_in: schemas.UserRegister, db: Session = Depends(get_db)):
    """Register a new user analyst account."""
    existing_user = db.query(models.User).filter(
        (models.User.username == user_in.username) | 
        (models.User.email == user_in.email)
    ).first()
    if existing_user:
        if existing_user.username == user_in.username:
            raise HTTPException(status_code=400, detail="Username is already registered.")
        else:
            raise HTTPException(status_code=400, detail="Email is already registered.")
            
    hashed_pwd = auth.get_password_hash(user_in.password)
    db_user = models.User(
        username=user_in.username,
        email=user_in.email,
        hashed_password=hashed_pwd
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user


@app.post("/auth/login", tags=["Authentication"])
def login(user_in: schemas.UserLogin, db: Session = Depends(get_db)):
    """Authenticate credentials and return a JWT access token."""
    user = db.query(models.User).filter(models.User.username == user_in.username).first()
    if not user or not auth.verify_password(user_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(data={"sub": user.username})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "username": user.username,
        "email": user.email
    }


# ==========================================
# 2. SCANNING ENDPOINTS
# ==========================================
@app.post("/scan-url", tags=["Scanners"])
def scan_url_endpoint(
    request: schemas.URLScanRequest, 
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user)
):
    """
    Scan a URL in real-time.
    Optionally accepts a JWT Bearer token to associate this scan with a user account.
    """
    url = request.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="URL cannot be empty.")
        
    scan_res = scan_url(url, db)
    
    # Save the scan history
    db_scan = models.Scan(
        user_id=current_user.id if current_user else None,
        type="URL",
        target=url,
        result=scan_res["result"],
        score=scan_res["score"],
        details=scan_res["details"]
    )
    db.add(db_scan)
    
    # Auto-blacklist confirmed phishing sites in local Threat Intel
    if scan_res["result"] == "PHISHING":
        existing_flagged = db.query(models.FlaggedURL).filter(models.FlaggedURL.url == url).first()
        if not existing_flagged:
            flagged = models.FlaggedURL(
                url=url,
                reason=scan_res["reasons"][0] if scan_res["reasons"] else "Automated system classification",
                flagged_by="SYSTEM"
            )
            db.add(flagged)
            
    db.commit()
    db.refresh(db_scan)
    
    # Add record ID to scan response
    scan_res["id"] = db_scan.id
    return scan_res


@app.post("/scan-message", tags=["Scanners"])
def scan_message_endpoint(
    request: schemas.MessageScanRequest,
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user)
):
    """
    Analyze standard messages (SMS, WhatsApp, Email) for social engineering and scam language.
    """
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message text cannot be empty.")
        
    scan_res = scan_message(text)
    
    # Save to message logs
    db_msg = models.Message(
        user_id=current_user.id if current_user else None,
        content=text,
        scam_probability=scan_res["score"],
        features=scan_res["details"]
    )
    db.add(db_msg)
    db.flush()
    
    # Save to general scan logs
    db_scan = models.Scan(
        user_id=current_user.id if current_user else None,
        type="MESSAGE",
        target=text[:100] + ("..." if len(text) > 100 else ""),
        result=scan_res["result"],
        score=scan_res["score"],
        details=scan_res["details"]
    )
    db.add(db_scan)
    db.commit()
    db.refresh(db_scan)
    
    scan_res["id"] = db_scan.id
    return scan_res


@app.post("/scan-qr", tags=["Scanners"])
async def scan_qr_endpoint(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user)
):
    """
    Upload a QR code image to decode and scan the encapsulated URL.
    """
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    if img is None:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.")
        
    detector = cv2.QRCodeDetector()
    url_payload, bbox, straight_qrcode = detector.detectAndDecode(img)
    
    if not url_payload:
        raise HTTPException(
            status_code=400, 
            detail="No QR code detected in the uploaded image. Please ensure the QR code is centered and clear."
        )
        
    # Analyze the decoded URL
    scan_res = scan_url(url_payload, db)
    
    # Log scan
    db_scan = models.Scan(
        user_id=current_user.id if current_user else None,
        type="QR",
        target=url_payload,
        result=scan_res["result"],
        score=scan_res["score"],
        details=scan_res["details"]
    )
    db.add(db_scan)
    db.commit()
    db.refresh(db_scan)
    
    return {
        "id": db_scan.id,
        "decoded_url": url_payload,
        "scan_result": scan_res
    }


# ==========================================
# 3. ANALYTICS & HISTORY ENDPOINTS
# ==========================================
@app.get("/history", response_model=List[schemas.ScanResponse], tags=["Analytics"])
def get_history(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get the scan history for the authenticated analyst user."""
    scans = db.query(models.Scan).filter(models.Scan.user_id == current_user.id).order_by(models.Scan.created_at.desc()).all()
    # Format database rows to schema shape
    result = []
    for s in scans:
        result.append(schemas.ScanResponse(
            id=s.id,
            user_id=s.user_id,
            type=s.type,
            target=s.target,
            result=s.result,
            score=s.score,
            details=s.details,
            created_at=s.created_at
        ))
    return result


@app.get("/dashboard/stats", response_model=schemas.DashboardStats, tags=["Analytics"])
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Get aggregated threat metrics and historical scanning data for the Recharts dashboard.
    Returns:
    - total scan counts
    - threat type segmentations
    - historical threat trends (past 7 days)
    - risk level splits (pie charts)
    """
    user_id = current_user.id
    
    # Counts
    total_scans = db.query(models.Scan).filter(models.Scan.user_id == user_id).count()
    threats_detected = db.query(models.Scan).filter(
        models.Scan.user_id == user_id, 
        models.Scan.result.in_(["PHISHING", "SCAM"])
    ).count()
    suspicious_detected = db.query(models.Scan).filter(
        models.Scan.user_id == user_id, 
        models.Scan.result == "SUSPICIOUS"
    ).count()
    safe_scans = db.query(models.Scan).filter(
        models.Scan.user_id == user_id, 
        models.Scan.result == "SAFE"
    ).count()
    
    threat_ratio = (threats_detected / total_scans * 100.0) if total_scans > 0 else 0.0
    
    # Recent scans
    recent_db = db.query(models.Scan).filter(
        models.Scan.user_id == user_id
    ).order_by(models.Scan.created_at.desc()).limit(5).all()
    
    recent_activity = []
    for s in recent_db:
        recent_activity.append(schemas.ScanResponse(
            id=s.id,
            user_id=s.user_id,
            type=s.type,
            target=s.target,
            result=s.result,
            score=s.score,
            details=s.details,
            created_at=s.created_at
        ))
        
    # Generate past 7 days trend data
    trends = []
    now = datetime.datetime.utcnow()
    for i in range(6, -1, -1):
        day = now - datetime.timedelta(days=i)
        day_start = datetime.datetime(day.year, day.month, day.day, 0, 0, 0)
        day_end = datetime.datetime(day.year, day.month, day.day, 23, 59, 59)
        
        day_label = day.strftime("%b %d")
        
        scans_count = db.query(models.Scan).filter(
            models.Scan.user_id == user_id,
            models.Scan.created_at >= day_start,
            models.Scan.created_at <= day_end
        ).count()
        
        threats_count = db.query(models.Scan).filter(
            models.Scan.user_id == user_id,
            models.Scan.result.in_(["PHISHING", "SCAM"]),
            models.Scan.created_at >= day_start,
            models.Scan.created_at <= day_end
        ).count()
        
        trends.append(schemas.ThreatTrendPoint(
            date=day_label,
            scans=scans_count,
            threats=threats_count
        ))
        
    # Risk distribution pie chart segments
    risk_distribution = [
        schemas.RiskDistribution(name="Safe", value=safe_scans),
        schemas.RiskDistribution(name="Suspicious", value=suspicious_detected),
        schemas.RiskDistribution(name="Phishing/Scams", value=threats_detected)
    ]
    
    return schemas.DashboardStats(
        total_scans=total_scans,
        threats_detected=threats_detected,
        suspicious_detected=suspicious_detected,
        safe_scans=safe_scans,
        threat_ratio=round(threat_ratio, 1),
        recent_activity=recent_activity,
        trends=trends,
        risk_distribution=risk_distribution
    )


# ==========================================
# 4. REPORT & THREAT INTELLIGENCE ENDPOINTS
# ==========================================
@app.post("/report", response_model=schemas.ReportResponse, tags=["Threat Intelligence"])
def submit_report(
    report_in: schemas.ReportCreate,
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_optional_current_user)
):
    """
    Allow users to submit new phishing URLs they discover, or report potential false positives.
    """
    url = report_in.url.strip()
    if not url:
        raise HTTPException(status_code=400, detail="Reported URL cannot be empty.")
        
    db_report = models.Report(
        user_id=current_user.id if current_user else None,
        url=url,
        user_comment=report_in.user_comment,
        status="PENDING"
    )
    db.add(db_report)
    
    # Proactively add to flagged URLs as USER_REPORT
    existing_flagged = db.query(models.FlaggedURL).filter(models.FlaggedURL.url == url).first()
    if not existing_flagged:
        flagged = models.FlaggedURL(
            url=url,
            reason=report_in.user_comment or "Flagged by user submission",
            flagged_by="USER_REPORT"
        )
        db.add(flagged)
        
    db.commit()
    db.refresh(db_report)
    return db_report
