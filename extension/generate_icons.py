import os
import cv2
import numpy as np

# Ensure icons directory exists
icons_dir = os.path.join(os.path.dirname(__file__), "icons")
os.makedirs(icons_dir, exist_ok=True)

def generate_shield_icon(size):
    """Draw a cybersecurity shield and exclamation warning icon using OpenCV BGRA channels."""
    img = np.zeros((size, size, 4), dtype=np.uint8)
    
    center = size // 2
    r_outer = int(size * 0.42)
    
    # BGRA representation: Shield outer shape (Pulsing Red: B=80, G=80, R=239)
    shield_color = (80, 80, 239, 255)
    # Warnings inner outline (Amber: B=11, G=158, R=245)
    amber_color = (11, 158, 245, 255)
    # Exclamation mark (White: B=255, G=255, R=255)
    white_color = (255, 255, 255, 255)
    
    # Outer ring
    cv2.circle(img, (center, center), r_outer, shield_color, thickness=max(1, size // 10))
    
    # Draw a mini shield polygon inside
    pts = np.array([
        [center, center - r_outer // 2],
        [center + r_outer // 2, center - r_outer // 2],
        [center + r_outer // 2, center + r_outer // 6],
        [center, center + r_outer],
        [center - r_outer // 2, center + r_outer // 6],
        [center - r_outer // 2, center - r_outer // 2]
    ], np.int32)
    pts = pts.reshape((-1, 1, 2))
    cv2.polylines(img, [pts], True, amber_color, thickness=max(1, size // 14))
    
    # Draw warning exclamation point inside
    cv2.line(img, (center, center - r_outer // 3), (center, center + r_outer // 6), white_color, thickness=max(1, size // 14))
    cv2.circle(img, (center, center + r_outer // 3), max(1, size // 20), white_color, -1)

    # Save the PNG
    cv2.imwrite(os.path.join(icons_dir, f"icon{size}.png"), img)
    print(f"[*] Generated icon{size}.png successfully")

if __name__ == "__main__":
    print("[*] Launching icon generator...")
    for s in [16, 48, 128]:
        generate_shield_icon(s)
    print("[+] All icons generated successfully.")
