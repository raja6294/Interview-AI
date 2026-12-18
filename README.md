# 🤖 AI-Based Smart Interview Assessment Platform

### A Multimodal AI Framework for Automated Evaluation of Candidate Communication, Technical Competence & Confidence

<p align="center">
  <b>Developed by Team DOOMS</b><br>
  An intelligent interview assessment platform powered by Artificial Intelligence, NLP, Speech Recognition, and Computer Vision.
</p>

---

## 📌 Overview

Traditional interview processes are often time-consuming, expensive, and dependent on subjective human evaluation. Assessing a candidate's technical knowledge, communication abilities, and confidence consistently can be challenging.

**AI-Based Smart Interview Assessment Platform** aims to solve these problems through an intelligent, web-based interview system that automates candidate evaluation using multiple AI technologies.

The platform conducts role-specific technical and behavioral interviews, captures candidate audio and video responses, analyzes them using AI models, and generates structured performance reports with scores, strengths, and areas for improvement.

Our goal is to make interview preparation and candidate assessment more efficient, consistent, scalable, and explainable.

## 🎯 Problem Statement

Traditional interview systems face several challenges:

- **Time-consuming process:** Manual interviews require significant time and resources.
- **Subjective evaluation:** Different interviewers may evaluate the same candidate differently.
- **Difficulty measuring soft skills:** Communication, fluency, and confidence are difficult to assess consistently.
- **Limited scalability:** Conducting large numbers of interviews requires considerable human effort.

## 💡 Our Proposed Solution

We propose an AI-powered interview assessment system that combines Speech Recognition, Natural Language Processing, Large Language Models, and Computer Vision.

The system evaluates candidates across three major dimensions:

1. **Communication Assessment** – Evaluates fluency, vocabulary, grammar, clarity, relevance, speaking rate, pauses, and filler words.
2. **Technical Assessment** – Evaluates answer correctness, semantic similarity, conceptual understanding, depth, and reasoning.
3. **Confidence Assessment** – Analyzes observable visual and audio signals, including eye contact, facial landmarks, head orientation, vocal tone, and speech rate.

## ✨ Key Features

- 🎤 **Automated AI Interviews:** Conduct role-specific technical and behavioral interviews.
- 🎥 **Real-Time Audio & Video Capture:** Capture candidate responses through microphone and webcam.
- 🗣️ **Speech-to-Text Conversion:** Convert spoken responses into text using Whisper ASR.
- 🧠 **AI-Based Answer Evaluation:** Use semantic similarity and LLM-based scoring to evaluate technical answers.
- 💬 **Communication Analysis:** Analyze fluency, vocabulary, grammar, clarity, speaking rate, and filler words.
- 👁️ **Computer Vision Analysis:** Analyze facial landmarks, eye contact, and head orientation.
- 📊 **Weighted Scoring Engine:** Calculate an overall performance score using six evaluation criteria.
- 📈 **Visual Feedback Reports:** Present assessment results through radar charts and performance timelines.
- 🎯 **Personalized Improvement Suggestions:** Highlight strengths and areas that candidates can improve.

## ⚙️ How It Works

The platform follows a six-stage assessment pipeline:

| Stage | Process | Description |
|---|---|---|
| 01 | Setup | Select role, difficulty, and interview type. |
| 02 | Capture | Record candidate answers through audio and video. |
| 03 | Transcribe | Convert speech into text using Whisper ASR. |
| 04 | Analyse | Evaluate answers using NLP, LLMs, and Computer Vision. |
| 05 | Score | Calculate a weighted composite performance score. |
| 06 | Report | Generate scores, strengths, and improvement suggestions. |

## 🧩 Three Evaluation Modules

### 1. Communication Assessment

**Technologies:** Whisper ASR + NLP

The communication module analyzes the candidate's spoken responses.

Evaluation parameters:
- Speech fluency
- Vocabulary usage
- Grammatical accuracy
- Answer clarity and relevance
- Speaking rate
- Pauses and filler words

### 2. Technical Assessment

**Technologies:** Semantic Similarity + LLM

The technical evaluation module analyzes the quality and correctness of candidate answers.

Evaluation parameters:
- Keyword matching
- Semantic similarity with model answers
- Technical correctness
- Depth of explanation
- Logical reasoning
- Missing concepts and incorrect claims

### 3. Confidence Assessment

**Technologies:** Computer Vision + Audio Analysis

The confidence module analyzes observable presentation and delivery signals.

Evaluation parameters:
- Facial landmark detection
- Eye contact
- Facial expressions
- Head orientation
- Vocal tone
- Speaking rate
- Confidence timeline

*Note: Confidence feedback is intended for coaching and self-improvement. It describes observable delivery signals rather than judging personality or employability.*

## 📊 Weighted Scoring Mechanism

The platform uses six weighted evaluation criteria to calculate the overall performance index.

| Evaluation Criteria | Weight |
|---|---:|
| Technical Knowledge | 40% |
| Answer Relevance | 15% |
| Communication | 20% |
| Answer Structure | 10% |
| Speaking Delivery | 10% |
| Video Presentation | 5% |
| **Total** | **100%** |

### Scoring Formula

```text
Overall Score =

Technical Knowledge × 0.40
+ Communication × 0.20
+ Answer Relevance × 0.15
+ Answer Structure × 0.10
+ Speaking Delivery × 0.10
+ Video Presentation × 0.05
```

The scoring criteria are grouped into three major dimensions:

- Technical: 55%
- Communication: 30%
- Confidence: 15%

The final report provides an overall score out of 100, module-wise performance, strengths, and areas requiring improvement.

## 🏗️ System Architecture

The platform is designed using a modular architecture consisting of four major layers:

### 1. Frontend Layer
- React.js
- Vite
- Tailwind CSS
- Webcam and microphone integration
- Role-specific interview interface

### 2. Media Backend Layer
- Node.js
- Express.js
- REST APIs
- WebSocket-based media handling
- MongoDB for users, interviews, responses, and scores

### 3. AI Processing Layer
- Python
- FastAPI
- Whisper ASR
- NLP
- OpenAI / Gemini API
- OpenCV
- MediaPipe
- CNN-based analysis

### 4. Reporting Layer
- Weighted scoring engine
- Module-wise assessment
- Radar charts
- Confidence and performance timelines
- Structured feedback reports

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Service | Python, FastAPI |
| Speech Recognition | OpenAI Whisper |
| NLP & LLM | OpenAI API, Gemini API |
| Computer Vision | OpenCV, MediaPipe |
| Deep Learning | CNN |
| Communication | REST API, WebSocket |

## 🚀 Applications

- Campus placement preparation
- Corporate recruitment
- Automated preliminary candidate assessment
- Mock interview practice
- Technical interview preparation
- Communication skills improvement

## 🔮 Future Scope

We plan to extend the platform with additional intelligent capabilities:

- 🌐 Multilingual interview support.
- 📄 Resume-based personalized interviews.
- 🏢 Company-specific interview sessions.
- 👨‍💼 Admin and interviewer dashboards.
- 📹 Advanced interview proctoring.
- 📈 Sentiment trend analysis.
- 🎯 Adaptive question generation based on candidate performance.
- 📊 Advanced candidate comparison and analytics.





We welcome ideas and suggestions that can improve this project.

If you would like to contribute:

1. Fork this repository.
2. Create a new feature branch.
3. Make your changes.
4. Commit and push your changes.
5. Open a Pull Request.

## 📄 License


</p>