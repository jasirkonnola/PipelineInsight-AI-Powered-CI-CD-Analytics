# PipelineInsight: AI-Powered CI/CD Analytics

A premium analytics dashboard to monitor and predict failures in CI/CD pipelines, supporting data from GitHub and GitLab.

## Features

- **Multi-Provider Support**: Analyze pipelines from GitHub and GitLab.

![Dashboard Preview](dashboard_preview.png)

- **Interactive Dashboard**:
    - **Pipeline Status**: Visualize success, failure, and skipped rates.
    - **Duration Trends**: Track build times over time.
    - **Daily Volume**: Monitor the number of pipeline runs per day.
- **Premium UI**: Dark-themed, glassmorphism design with responsive tables and smooth animations.
- **Range Filtering**: Filter data by Last 7, 30, 90 days or All Time.
- **Execution History**: Detailed, slidable log of recent pipeline runs.

## Setup

1. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Run the Application**:
   ```bash
   python app.py
   ```

3. **Access the Dashboard**:
   Open browser at `http://localhost:5000` (Index) or `http://localhost:5000/home` (Premium Home).

## Data

The application fetches raw data from provider APIs and processes it into CSV format for analysis.
- **Raw Data**: stored in `data/raw/`
- **Processed Data**: stored in `data/processed/`

## Scripts

- `app.py`: Main Flask application.
- `scripts/fetch_github_data.py`: Fetches workflow runs from GitHub API.
- `scripts/fetch_gitlab_data.py`: Fetches pipeline data from GitLab API.
- `scripts/extract_features.py`: Processes raw JSON into CSV with timestamps.
