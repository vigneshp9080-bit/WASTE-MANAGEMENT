import numpy as np
from sklearn.linear_model import LinearRegression
import joblib

# Sample training data (waste weight kg → compost yield kg)
X = np.array([[1], [2], [3], [4], [5]])
y = np.array([0.5, 1.0, 1.5, 2.0, 2.5])  # approx 50% conversion

model = LinearRegression()
model.fit(X, y)

joblib.dump(model, "yield_model.pkl")

print("Model trained and saved!")