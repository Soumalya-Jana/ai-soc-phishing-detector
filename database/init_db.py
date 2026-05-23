import os
import sys
import datetime
from sqlalchemy.orm import Session

# Add project root to python path to allow importing app modules
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(project_root)

from backend.app.database import Base, engine, SessionLocal
from backend.app.models import User, Scan, FlaggedURL, Report, Message
import bcrypt

def seed_database(db: Session):
    print("[*] Seeding database with initial data...")
    
    # 1. Create a default user
    default_user = db.query(User).filter_by(username="secops_analyst").first()
    if not default_user:
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw("analyst_secure_password_2026".encode('utf-8'), salt).decode('utf-8')
        default_user = User(
            username="secops_analyst",
            email="analyst@cybersec.local",
            hashed_password=hashed
        )
        db.add(default_user)
        db.flush()  # Populates user id
        print(f"[+] Created user: {default_user.username}")
    else:
        print("[*] User already exists")

    # 2. Add some flagged URLs
    existing_flagged = db.query(FlaggedURL).first()
    if not existing_flagged:
        flagged_items = [
            FlaggedURL(url="http://signin.paypal.com-webscr-login.info/secure-login", reason="Phishing: Spoofed PayPal login portal", flagged_by="SYSTEM"),
            FlaggedURL(url="http://verification-chase-online.com/login.php", reason="Phishing: Spoofed Chase Bank signin", flagged_by="SYSTEM"),
            FlaggedURL(url="http://secure-login-amazon-update.xyz/signin", reason="Credential Theft: Amazon accounts", flagged_by="SYSTEM"),
            FlaggedURL(url="http://wells-fargo-banking-update.secure-system-auth.com", reason="Phishing: Wells Fargo brand spoofing", flagged_by="SYSTEM"),
            FlaggedURL(url="http://netflix-free-premium-promo.net/claim", reason="Scam: Fake subscription giveaway", flagged_by="SYSTEM"),
            FlaggedURL(url="https://bit.ly/3yR9t92", reason="Malicious Shortener redirect", flagged_by="USER_REPORT"),
        ]
        db.add_all(flagged_items)
        print(f"[+] Added {len(flagged_items)} flagged threat intelligence URLs")
    
    # 3. Add rich scan history over the last 7 days for dashboard charts
    existing_scans = db.query(Scan).first()
    if not existing_scans:
        now = datetime.datetime.utcnow()
        
        # Helper to generate dates in the past
        def days_ago(d):
            return now - datetime.timedelta(days=d)
            
        scans = [
            # Day 6 ago
            Scan(
                user_id=default_user.id, type="URL", target="https://www.google.com",
                result="SAFE", score=2.0, created_at=days_ago(6),
                details_str='{"reasons":[], "is_https": true, "url_length": 22}'
            ),
            Scan(
                user_id=default_user.id, type="URL", target="http://verify-identity-capitalone.xyz/login",
                result="PHISHING", score=92.0, created_at=days_ago(6),
                details_str='{"reasons":["Unencrypted connection (No HTTPS detected)", "Contains high-risk brand or security terms: login", "High-risk domain suffix"], "is_https": false, "url_length": 43}'
            ),
            # Day 5 ago
            Scan(
                user_id=default_user.id, type="URL", target="https://github.com",
                result="SAFE", score=1.5, created_at=days_ago(5),
                details_str='{"reasons":[], "is_https": true, "url_length": 22}'
            ),
            Scan(
                user_id=default_user.id, type="MESSAGE", target="Hi Mom, I just arrived safely at the hotel.",
                result="SAFE", score=5.0, created_at=days_ago(5),
                details_str='{"reasons":[], "urgency_detected": false}'
            ),
            Scan(
                user_id=default_user.id, type="URL", target="http://wells-fargo-banking-update.secure-system-auth.com",
                result="PHISHING", score=96.0, created_at=days_ago(5),
                details_str='{"reasons":["Unencrypted connection (No HTTPS)", "Brand keywords: wells-fargo", "Excessive subdomains"], "is_https": false, "url_length": 58}'
            ),
            # Day 4 ago
            Scan(
                user_id=default_user.id, type="QR", target="https://wikipedia.org",
                result="SAFE", score=3.0, created_at=days_ago(4),
                details_str='{"reasons":[], "source": "QR Code Image"}'
            ),
            Scan(
                user_id=default_user.id, type="MESSAGE", target="URGENT: Your online banking access is suspended. Verify immediately at http://secure-bank-login.xyz",
                result="SCAM", score=88.0, created_at=days_ago(4),
                details_str='{"reasons":["Urgency language keywords", "Payment/Credentials request", "Suspicious link present"], "urgency_detected": true}'
            ),
            # Day 3 ago
            Scan(
                user_id=default_user.id, type="URL", target="https://amazon.com",
                result="SAFE", score=4.0, created_at=days_ago(3),
                details_str='{"reasons":[], "is_https": true}'
            ),
            Scan(
                user_id=default_user.id, type="URL", target="https://bit.ly/3yR9t92",
                result="SUSPICIOUS", score=65.0, created_at=days_ago(3),
                details_str='{"reasons":["URL shortener service detected", "Obfuscated target redirect"], "is_https": true}'
            ),
            # Day 2 ago
            Scan(
                user_id=default_user.id, type="QR", target="http://win-iphone-rewards-now.xyz/spin",
                result="PHISHING", score=91.0, created_at=days_ago(2),
                details_str='{"reasons":["Unencrypted connection", "Contains suspicious keywords: win", "Malicious QR payload"], "source": "QR Code"}'
            ),
            Scan(
                user_id=default_user.id, type="MESSAGE", target="Can you please review the Q1 slide deck?",
                result="SAFE", score=10.0, created_at=days_ago(2),
                details_str='{"reasons":[]}'
            ),
            # Yesterday
            Scan(
                user_id=default_user.id, type="URL", target="https://stackoverflow.com",
                result="SAFE", score=2.5, created_at=days_ago(1),
                details_str='{"reasons":[]}'
            ),
            Scan(
                user_id=default_user.id, type="MESSAGE", target="Dear customer, your credit card has been temporarily blocked. Verify immediately.",
                result="SCAM", score=84.0, created_at=days_ago(1),
                details_str='{"reasons":["Urgency terms", "Financial block notice"]}'
            ),
            # Today
            Scan(
                user_id=default_user.id, type="URL", target="http://192.168.99.12/update/account/credentials.html",
                result="PHISHING", score=98.0, created_at=now,
                details_str='{"reasons":["Unencrypted connection", "Host is raw IP address", "Suspicious keywords: update, account"], "is_https": false}'
            ),
            Scan(
                user_id=default_user.id, type="URL", target="https://www.paypal.com/myaccount/summary",
                result="SAFE", score=1.2, created_at=now,
                details_str='{"reasons":[]}'
            )
        ]
        db.add_all(scans)
        print(f"[+] Added {len(scans)} scan history entries representing historical security events")

    db.commit()
    print("[+] Seeding completed successfully.")

def init_db():
    print("[*] Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("[+] Tables created successfully.")
    
    db = SessionLocal()
    try:
        seed_database(db)
    except Exception as e:
        print(f"[-] Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_db()
