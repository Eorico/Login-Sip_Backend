from fastapi import FastAPI
from pydantic import BaseModel
import pickle, re, os, random
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB

from words import SHORT_WORDS, AI_RESPONSES

# --------- Load or train model ---------
script_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(script_dir, "model.pkl")
vectorizer_path = os.path.join(script_dir, "vectorizer.pkl")
csv_path = os.path.join(script_dir, "training_data.csv")

if os.path.exists(model_path) and os.path.exists(vectorizer_path):
    # Load saved model
    with open(model_path, "rb") as f:
        model = pickle.load(f)
    with open(vectorizer_path, "rb") as f:
        vectorizer = pickle.load(f)
else:
    # Load training data
    data = pd.read_csv(csv_path)

    # Preprocessing function
    def preprocess(text: str):
        text = text.lower()
        text = re.sub(r"i'm", "i am", text)
        text = re.sub(r"\bim\b", "i am", text)
        text = re.sub(r"[^a-z\s]", "", text)
        # Simple negation handling
        text = re.sub(r"not happy", "sad", text)
        text = re.sub(r"not sad", "happy", text)
        return text

    data["text"] = data["text"].apply(preprocess)

    # Vectorize
    vectorizer = TfidfVectorizer()
    X = vectorizer.fit_transform(data["text"])
    y = data["emotion"]

    # Train model
    model = MultinomialNB()
    model.fit(X, y)

    # Save model & vectorizer
    with open(model_path, "wb") as f:
        pickle.dump(model, f)
    with open(vectorizer_path, "wb") as f:
        pickle.dump(vectorizer, f)

# --------- FastAPI app ---------
app = FastAPI(title="ML Emotion API")

class UserInput(BaseModel):
    text: str

def preprocess(text: str):
    text = text.lower()
    text = re.sub(r"i'm", "i am", text)
    text = re.sub(r"\bim\b", "i am", text)
    text = re.sub(r"[^a-z\s]", "", text)
    return text

@app.get("/")
def root():
    return {
        "status": "ML Emotion API is running",
        "available_endpoints": [
            { "POST": "/predict_emotions", "description": "Predicts emotion from text" }
        ]
    }

@app.post("/predict_emotions")
def predictEmotions(userInput: UserInput):
    text = preprocess(userInput.text.strip())
    
    for word, emo in SHORT_WORDS.items():
        if word in text:
            emotion = emo
            confidence = 1.0
            break
        
    else: 
        X = vectorizer.transform([text])
        probs = model.predict_proba(X)[0]
        emotion_idx = probs.argmax()
        emotion = model.classes_[emotion_idx]
        confidence = probs[emotion_idx]
        if confidence < 0.2:
            emotion = "neutral"
    
    aiMessage = random.choice(AI_RESPONSES.get(emotion,AI_RESPONSES["neutral"]))

    return {
        "text": userInput.text,
        "emotion": emotion, 
        "confidence": float(confidence),
        "ai_message": aiMessage
        }
