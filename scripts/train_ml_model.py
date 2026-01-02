import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt
import os

# -----------------------------
# Paths
# -----------------------------
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_FILE = os.path.join(BASE_DIR, "data", "processed", "ci_cd_pipeline_multi_repo.csv")

# -----------------------------
# Load dataset
# -----------------------------
df = pd.read_csv(CSV_FILE)
print("Dataset shape:", df.shape)
print(df["pipeline_status"].value_counts())

# -----------------------------
# Preprocessing
# -----------------------------
# Categorical features: workflow_name, branch, repo_name
categorical_cols = ["workflow_name", "branch", "repo_name"]
df_encoded = pd.get_dummies(df, columns=categorical_cols, drop_first=True)

# Numeric features: build_time_seconds, commit_size, cpu_usage, memory_usage
numeric_cols = ["build_time_seconds", "commit_size", "cpu_usage", "memory_usage"]
scaler = StandardScaler()
df_encoded[numeric_cols] = scaler.fit_transform(df_encoded[numeric_cols])

# -----------------------------
# Split dataset
# -----------------------------
X = df_encoded.drop(["pipeline_id", "commit_sha", "pipeline_status"], axis=1)
y = df_encoded["pipeline_status"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# -----------------------------
# Train ML model
# -----------------------------
clf = RandomForestClassifier(n_estimators=100, random_state=42)
clf.fit(X_train, y_train)

y_pred = clf.predict(X_test)

# -----------------------------
# Evaluation
# -----------------------------
print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred))

print("\nClassification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

# -----------------------------
# Feature Importance
# -----------------------------
feature_importances = pd.Series(clf.feature_importances_, index=X_train.columns).sort_values(ascending=False)
plt.figure(figsize=(10,6))
feature_importances[:15].plot(kind="bar")
plt.title("Top 15 Feature Importances")
plt.ylabel("Importance")
plt.tight_layout()
plt.show()
