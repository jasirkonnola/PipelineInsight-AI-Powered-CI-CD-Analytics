from flask import Flask, jsonify, render_template, request
import pandas as pd
import os
import sys

# Ensure we can import from scripts
sys.path.append(os.path.join(os.path.dirname(__file__), 'scripts'))
from fetch_github_data import fetch_github_data
from fetch_gitlab_data import fetch_gitlab_data
from extract_features import extract_features

app = Flask(__name__)

# Constants
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
PROCESSED_DATA_FILE = os.path.join(DATA_DIR, "processed", "ci_cd_pipeline_basic.csv")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/home')
def home():
    return render_template('home.html')

@app.route('/api/pipelines')
def get_pipelines():
    if not os.path.exists(PROCESSED_DATA_FILE):
        return jsonify({"error": "Data file not found"}), 404
    
    try:
        df = pd.read_csv(PROCESSED_DATA_FILE)
        data = df.to_dict(orient='records')
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/fetch-repo', methods=['POST'])
def fetch_repo():
    data = request.json
    owner = data.get('owner')
    repo = data.get('repo')
    provider = data.get('provider', 'github') # Default to github

    if not owner or not repo:
        return jsonify({"error": "Owner and Repo are required"}), 400

    try:
        raw_dir = os.path.join(DATA_DIR, "raw")
        raw_file = None

        # 1. Fetch Data based on Provider
        if provider == 'github':
            raw_file = fetch_github_data(owner, repo, output_dir=raw_dir)
        elif provider == 'gitlab':
            raw_file = fetch_gitlab_data(owner, repo, output_dir=raw_dir)
        else:
            return jsonify({"error": "Invalid provider"}), 400
        
        if not raw_file:
             return jsonify({"error": f"Failed to fetch data from {provider}"}), 500

        # 2. Process Data
        # Pass provider to extract_features for correct normalization
        success = extract_features(raw_file, PROCESSED_DATA_FILE, provider=provider)

        if not success:
             return jsonify({"error": "Failed to process data"}), 500

        return jsonify({"message": "Data updated successfully", "file": raw_file})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
