import datetime
import json
from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    scans = relationship("Scan", back_populates="user", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="user", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="user", cascade="all, delete-orphan")


class Scan(Base):
    __tablename__ = "scans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Nullable for anonymous scans
    type = Column(String(20), nullable=False)  # 'URL', 'MESSAGE', 'QR'
    target = Column(Text, nullable=False)      # The URL scanned or message analyzed
    result = Column(String(20), nullable=False)  # 'SAFE', 'SUSPICIOUS', 'PHISHING', 'SCAM'
    score = Column(Float, nullable=False)      # Risk score from 0.0 to 100.0
    details_str = Column(Text, name="details", default="{}")  # Serialized JSON of reasons, heuristic scores, etc.
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationship
    user = relationship("User", back_populates="scans")

    @property
    def details(self):
        try:
            return json.loads(self.details_str) if self.details_str else {}
        except Exception:
            return {}

    @details.setter
    def details(self, value):
        self.details_str = json.dumps(value)


class FlaggedURL(Base):
    __tablename__ = "flagged_urls"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String(512), unique=True, index=True, nullable=False)
    reason = Column(String(255), nullable=False)
    flagged_by = Column(String(50), default="SYSTEM")  # 'SYSTEM', 'USER'
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    url = Column(String(512), nullable=False)
    user_comment = Column(Text, nullable=True)
    status = Column(String(20), default="PENDING")  # 'PENDING', 'RESOLVED'
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationship
    user = relationship("User", back_populates="reports")


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    content = Column(Text, nullable=False)
    scam_probability = Column(Float, nullable=False)
    features_str = Column(Text, name="features", default="{}")  # Serialized NLP features
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationship
    user = relationship("User", back_populates="messages")

    @property
    def features(self):
        try:
            return json.loads(self.features_str) if self.features_str else {}
        except Exception:
            return {}

    @features.setter
    def features(self, value):
        self.features_str = json.dumps(value)
