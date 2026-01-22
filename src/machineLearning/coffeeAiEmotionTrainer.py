import os, pickle, re
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB

def preprocess(text):
    text = text.lower()
    text = re.sub(r"i'm", "i am", text)
    text = re.sub(r"\bim\b", "i am", text)
    text = re.sub(r"[^a-z\s]", "", text)
    return text

# Dynamic path to CSV
script_dir = os.path.dirname(os.path.abspath(__file__))
csv_path = os.path.join(script_dir, "training_data.csv")

# Load training data
data = pd.read_csv(csv_path)
data["text"] = data["text"].apply(preprocess)

# Convert text to numeric features
vectorizer = TfidfVectorizer(ngram_range=(1,2))
X = vectorizer.fit_transform(data["text"])
y = data["emotion"]

# Train model
model = MultinomialNB()
model.fit(X, y)

# Save model and vectorizer
with open(os.path.join(script_dir, "model.pkl"), "wb") as f:
    pickle.dump(model, f)
with open(os.path.join(script_dir, "vectorizer.pkl"), "wb") as f:
    pickle.dump(vectorizer, f)

print("Training complete. Model and vectorizer saved!")
