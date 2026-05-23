import os
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline

# Import feature extractor from current directory
from feature_extractor import url_to_feature_vector, get_feature_names

# Define directory to save models
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

# ==========================================
# 1. GENERATE SYNTHETIC DATA FOR URL MODEL
# ==========================================
def generate_url_dataset():
    print("[*] Generating synthetic URL dataset...")
    
    # List of high-quality benign URLs (Label 0)
    benign_urls = [
        "https://www.google.com",
        "https://www.github.com",
        "https://en.wikipedia.org/wiki/Main_Page",
        "https://www.microsoft.com/en-us",
        "https://www.apple.com",
        "https://www.amazon.com/gp/goldbox",
        "https://stackoverflow.com/questions",
        "https://www.nytimes.com",
        "https://www.bbc.co.uk",
        "https://www.netflix.com/browse",
        "https://www.linkedin.com/feed/",
        "https://docs.python.org/3/",
        "https://www.reddit.com",
        "https://www.zoom.us",
        "https://www.slack.com",
        "https://medium.com",
        "https://www.coursera.org",
        "https://www.udemy.com",
        "https://www.spotify.com",
        "https://www.paypal.com/myaccount/summary",
        "https://aws.amazon.com/console/",
        "https://www.dropbox.com",
        "https://www.ebay.com",
        "https://www.cnn.com",
        "https://dev.to",
        "https://www.cloudflare.com",
        "https://www.digitalocean.com",
        "https://www.gitlab.com",
        "https://news.ycombinator.com",
        "https://www.canva.com",
        "https://www.chase.com",
        "https://www.wellsfargo.com",
        "https://www.bankofamerica.com",
        "https://www.imdb.com",
        "https://www.weather.com",
        "https://www.adobe.com",
        "https://www.salesforce.com",
        "https://www.trello.com",
        "https://www.figma.com",
        "https://www.stripe.com"
    ]

    # List of typical phishing / malicious URLs (Label 1 = Phishing)
    phishing_urls = [
        "http://signin.paypal.com-webscr-login.info/secure-login",
        "http://192.168.99.12/update/account/credentials.html",
        "http://verification-chase-online.com/login.php",
        "https://bit.ly/3yR9t92",
        "http://tinyurl.com/bank-security-alert",
        "http://secure-login-amazon-update.xyz/signin",
        "http://netflix-free-premium-promo.net/claim",
        "http://wells-fargo-banking-update.secure-system-auth.com",
        "http://appleid-verification-support.icu/login",
        "http://myaccount-billing-update-ebay.com/signin",
        "http://refund-tax-government-portal.xyz/verify",
        "http://low-interest-loans-approved.net/apply",
        "http://win-iphone-rewards-now.xyz/spin",
        "http://security-alert-chasebank-online.info/verify",
        "http://203.0.113.50/netflix/login.html",
        "http://is.gd/reset_password_bank",
        "http://secure-checking-bofamerica.com/login",
        "http://confirm-identity-microsoft.net/auth",
        "http://facebook-security-check.cf/login.php",
        "http://walmart-giftcard-winner.xyz/claim",
        "http://reset-password-instagram.cc/auth",
        "http://support-google-account-recovery.net/signin",
        "http://dropbox-shared-file-download.com/login",
        "http://irs-tax-refund-portal.org/refund-claim",
        "http://fedex-package-tracking-alert.com/delivery",
        "http://dhl-express-shipment-onhold.info/update",
        "http://verify-identity-capitalone.xyz/login",
        "http://steam-community-free-skins.net/trade",
        "http://blockchain-wallet-verification.info/auth",
        "http://whatsapp-chat-backup-restore.xyz/download"
    ]
    
    # Build dataset by mapping labels
    data = []
    for url in benign_urls:
        features = url_to_feature_vector(url)
        data.append(features + [0])  # 0 = Safe
        
    for url in phishing_urls:
        features = url_to_feature_vector(url)
        data.append(features + [1])  # 1 = Phishing
        
    # Duplicate entries with small variations to make dataset larger and stable for training
    np.random.seed(42)
    # Add random modifications to features to synthesize a dataset of ~300 rows
    base_data = np.array(data)
    synthesized_data = []
    
    for row in base_data:
        synthesized_data.append(row)
        # Generate 4 synthetic variations
        for _ in range(4):
            new_row = row.copy().astype(float)
            # Add small random noise to continuous columns (url_length, entropy, counts)
            new_row[0] = max(10, new_row[0] + np.random.randint(-5, 10)) # url_length
            new_row[1] = max(1.0, new_row[1] + np.random.uniform(-0.3, 0.3)) # entropy
            new_row[2] = max(0, new_row[2] + np.random.randint(-1, 2)) # dot_count
            new_row[3] = max(0, new_row[3] + np.random.randint(0, 2)) # hyphen_count
            new_row[4] = max(0, new_row[4] + np.random.randint(0, 2)) # delim_count
            # Subdomains, has_ip, shortener, is_https, and keyword_count remain same or slightly perturbed
            synthesized_data.append(new_row)
            
    cols = get_feature_names() + ["label"]
    df = pd.DataFrame(synthesized_data, columns=cols)
    df["label"] = df["label"].astype(int)
    print(f"[+] URL dataset generated: {df.shape[0]} samples ({df[df['label'] == 0].shape[0]} Safe, {df[df['label'] == 1].shape[0]} Phishing)")
    return df

# ==========================================
# 2. GENERATE SYNTHETIC DATA FOR NLP MODEL
# ==========================================
def generate_nlp_dataset():
    print("[*] Generating synthetic NLP text dataset...")
    
    # Safe/Benign messages
    safe_texts = [
        "Hey! Are we still meeting for lunch today at 12:30?",
        "Can you please review the Q1 slide deck and send your feedback by EOD?",
        "Hi Mom, I just wanted to tell you that I arrived safely at the hotel. Talk to you tomorrow!",
        "Your flight check-in is now open. Terminal 2, flight BA254. Have a safe trip!",
        "Thanks for the birthday wishes! I had a great day with family.",
        "Could you send me the Zoom link for our project sync starting in 10 minutes?",
        "Hi John, I finished compiling the code. Let me know when you are ready to test it.",
        "Your package from Amazon is out for delivery. It should arrive by 8 PM.",
        "Hey, did you watch the match last night? What an amazing goal in the final minute!",
        "Just a reminder that the team dinner is scheduled for Thursday at 7 PM.",
        "Hello, this is Dr. Smith's office. We are confirming your appointment for tomorrow at 10 AM.",
        "Hi there, can you tell me if you have any tables available for 4 people tonight?",
        "Your subscription has successfully renewed. Thank you for being a customer.",
        "Hey, let me know if you need help moving the furniture this weekend. I'm free.",
        "Hi Sarah, could you forward me the email thread regarding the client budget?"
    ]
    
    # Scam / Phishing messages (highly urgent, financial requests, credential theft, fake rewards)
    scam_texts = [
        "URGENT: Your online banking access has been suspended due to suspicious login attempts. Verify your account now at http://secure-bank-login.xyz to restore access.",
        "Congratulations! Your phone number was selected as the winner of a $1,000 Walmart Gift Card. Click here to claim your reward immediately: http://giftcard-winners.net",
        "Action Required: Your Netflix subscription payment failed. To avoid immediate disruption of service, update your credit card details now: http://netflix-billing-update.xyz",
        "Hi Mom, I lost my phone and my wallet. I'm using a friend's phone to text you. I urgently need $450 to pay my rent today, please transfer to this bank account: Account 9872-3498.",
        "Alert: Unusual activity detected on your account. If this was not you, verify your identity immediately to prevent permanent account termination: http://verify-google-login.net",
        "Your parcel delivery has been suspended due to an incorrect shipping address. Please pay the $1.99 outstanding fee to resume delivery: http://dhl-express-redelivery.com",
        "Dear customer, your credit card has been temporarily blocked for security. Please activate it by logging in through our secure portal: http://activate-card-security.com",
        "Free cash prize! You have been awarded $5,000 in our weekly lottery. Click the link to register your payout options: http://lottery-claim-portal.com",
        "IRS Security Alert: Tax refund of $1,420.50 is waiting for you. Submit your routing and account number to finalize the transfer: http://irs-tax-refund.org/claim",
        "WhatsApp Security Notification: Someone is attempting to register a new device with your number. If this was not you, reply with the 6-digit SMS code we just sent you.",
        "Immediate payment notice: Your electricity bill is past due. To prevent immediate service disconnection, pay your outstanding bill of $185.50 here: http://utility-bill-pay.xyz",
        "Hey, I need you to buy 5 Apple Gift Cards ($100 each) for our client presentation. Scratch the backs and send me the codes here. I will reimburse you by end of day.",
        "Your account is about to be debited $799.00 for your computer security software renewal. If you did not authorize this, call our support line at 1-800-555-0199 immediately.",
        "Security Alert: Your crypto wallet backup phrase has expired. Import your seed phrase to sync and protect your assets: http://metamask-wallet-sync.com",
        "Final Notice: Court summons for unpaid parking fines. Review your case file and pay the fine at http://court-fines-portal.xyz before legal action is taken."
    ]
    
    # Combine into data frame
    texts = safe_texts + scam_texts
    # Label: 0 = Safe, 1 = Scam
    labels = [0] * len(safe_texts) + [1] * len(scam_texts)
    
    # Expand dataset to ~200 samples via small sentence combinations/variations for a robust TF-IDF model
    np.random.seed(42)
    expanded_texts = []
    expanded_labels = []
    
    # Safe variations
    for t in safe_texts:
        expanded_texts.append(t)
        expanded_labels.append(0)
        # Synthesize variations
        expanded_texts.append(t + " Let me know.")
        expanded_labels.append(0)
        expanded_texts.append("Hey! " + t)
        expanded_labels.append(0)
        expanded_texts.append(t.replace("Hi", "Hello").replace("Hey", "Hi"))
        expanded_labels.append(0)

    # Scam variations
    for t in scam_texts:
        expanded_texts.append(t)
        expanded_labels.append(1)
        # Synthesize variations
        expanded_texts.append("ALERT! " + t)
        expanded_labels.append(1)
        expanded_texts.append(t + " Call us immediately.")
        expanded_labels.append(1)
        expanded_texts.append(t.replace("URGENT", "IMMEDIATE ACTION REQUIRED").replace("Alert", "Warning"))
        expanded_labels.append(1)
        
    df = pd.DataFrame({
        "text": expanded_texts,
        "label": expanded_labels
    })
    
    print(f"[+] NLP dataset generated: {df.shape[0]} samples ({df[df['label'] == 0].shape[0]} Safe, {df[df['label'] == 1].shape[0]} Scam)")
    return df


# ==========================================
# 3. TRAINING PIPELINE
# ==========================================
def main():
    print("==================================================")
    print("      CYBERSEC AI/ML MODEL TRAINING PIPELINE      ")
    print("==================================================")
    
    # --- URL Phishing Model Training ---
    url_df = generate_url_dataset()
    
    X_url = url_df.drop(columns=["label"])
    y_url = url_df["label"]
    
    X_train_url, X_test_url, y_train_url, y_test_url = train_test_split(
        X_url, y_url, test_size=0.2, random_state=42, stratify=y_url
    )
    
    print("[*] Training Random Forest URL classifier...")
    url_model = RandomForestClassifier(n_estimators=100, max_depth=8, random_state=42)
    url_model.fit(X_train_url, y_train_url)
    
    y_pred_url = url_model.predict(X_test_url)
    url_acc = accuracy_score(y_test_url, y_pred_url)
    print(f"[+] URL Model Evaluation:")
    print(f"    - Accuracy: {url_acc:.4f}")
    print("    - Classification Report:")
    print(classification_report(y_test_url, y_pred_url, target_names=["Safe", "Phishing"]))
    
    # Save URL model
    url_model_path = os.path.join(MODEL_DIR, "url_model.pkl")
    joblib.dump(url_model, url_model_path)
    print(f"[+] Saved URL Model to: {url_model_path}")
    
    print("--------------------------------------------------")
    
    # --- NLP Text Scam Model Training ---
    nlp_df = generate_nlp_dataset()
    
    X_nlp = nlp_df["text"]
    y_nlp = nlp_df["label"]
    
    X_train_nlp, X_test_nlp, y_train_nlp, y_test_nlp = train_test_split(
        X_nlp, y_nlp, test_size=0.2, random_state=42, stratify=y_nlp
    )
    
    print("[*] Training TF-IDF + Random Forest message classifier pipeline...")
    # Using lowercase, word-level n-grams (1, 2) to capture combinations like "verify now" or "bank account"
    nlp_pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1, 2), stop_words='english', min_df=2)),
        ('clf', RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42))
    ])
    
    nlp_pipeline.fit(X_train_nlp, y_train_nlp)
    
    y_pred_nlp = nlp_pipeline.predict(X_test_nlp)
    nlp_acc = accuracy_score(y_test_nlp, y_pred_nlp)
    print(f"[+] NLP Model Evaluation:")
    print(f"    - Accuracy: {nlp_acc:.4f}")
    print("    - Classification Report:")
    print(classification_report(y_test_nlp, y_pred_nlp, target_names=["Safe", "Scam"]))
    
    # Save NLP model pipeline
    nlp_model_path = os.path.join(MODEL_DIR, "nlp_model.pkl")
    joblib.dump(nlp_pipeline, nlp_model_path)
    print(f"[+] Saved NLP Model Pipeline to: {nlp_model_path}")
    print("==================================================")
    print("[*] Training completed successfully!")

if __name__ == "__main__":
    main()
