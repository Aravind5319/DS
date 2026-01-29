from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional
import random

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from db_setup import Infrastructure

app = FastAPI(title="Urban Infrastructure Resilience API")

# ---------- DATABASE ----------
engine = create_engine("sqlite:///infrastructure.db")
SessionLocal = sessionmaker(bind=engine)

# ---------- INPUT SCHEMA ----------
class InfraInput(BaseModel):
    city: str
    structure_type: str
    structure_name: str

    age: Optional[int] = None
    usage: Optional[int] = None
    temperature: Optional[float] = None
    rainfall: Optional[float] = None
    previous_flood: Optional[bool] = None


# ---------- RANDOM SIMULATION ----------
def simulate_data(structure_type):
    return {
        "age": random.randint(10, 80),
        "usage": random.randint(3000, 120000),
        "temperature": random.randint(25, 45),
        "rainfall": random.randint(50, 250),
        "previous_flood": random.choice([True, False])
    }


# ---------- FETCH FROM DB ----------
def get_from_db(city, structure_name):
    db = SessionLocal()
    record = db.query(Infrastructure).filter(
        Infrastructure.city.ilike(city),
        Infrastructure.structure_name.ilike(structure_name)
    ).first()
    db.close()

    if record:
        return {
            "age": record.age,
            "usage": record.usage,
            "temperature": record.temperature,
            "rainfall": record.rainfall,
            "previous_flood": record.previous_flood
        }
    return None


# ---------- MERGE LOGIC ----------
def merge_data(user, base):
    final = base.copy()
    for field in final:
        value = getattr(user, field)
        if value is not None:
            final[field] = value
    return final


# ---------- AI RISK AGENT ----------
def ai_risk_agent(data):
    score = 0
    reasons = []

    if data["age"] > 30:
        score += 20; reasons.append("aging structure")
    if data["usage"] > 8000:
        score += 20; reasons.append("high usage load")
    if data["temperature"] > 40:
        score += 15; reasons.append("high temperature stress")
    if data["rainfall"] > 150:
        score += 20; reasons.append("heavy rainfall")
    if data["previous_flood"]:
        score += 25; reasons.append("history of flooding")

    level = "Low" if score < 40 else "Medium" if score < 70 else "High"
    return score, level, ", ".join(reasons)


# ---------- RAG AGENT ----------
def rag_agent(structure_type, risk_level, reason):
    if risk_level == "High":
        return f"The {structure_type} is highly vulnerable due to {reason}. Immediate reinforcement is recommended."
    if risk_level == "Medium":
        return f"The {structure_type} shows moderate risk due to {reason}. Preventive maintenance is advised."
    return f"The {structure_type} shows low risk. Current resilience is adequate."


# ---------- CHECK IF ALL INPUTS GIVEN ----------
def all_inputs_given(data):
    return all([
        data.age is not None,
        data.usage is not None,
        data.temperature is not None,
        data.rainfall is not None,
        data.previous_flood is not None
    ])


# ---------- API ----------
@app.post("/predict")
def predict(data: InfraInput):

    db_data = get_from_db(data.city, data.structure_name)

    if db_data:
        base_data = db_data
        source = "database"
    else:
        base_data = simulate_data(data.structure_type)
        source = "simulated"

    final_data = merge_data(data, base_data)

    score, level, reason = ai_risk_agent(final_data)
    explanation = rag_agent(data.structure_type, level, reason)

    # RESPONSE LOGIC
    if all_inputs_given(data):
        return {
            "city": data.city,
            "structure": data.structure_name,
            "risk_level": level,
            "resilience_explanation": explanation
        }

    return {
        "city": data.city,
        "structure": data.structure_name,
        "data_source": source,
        "used_data": final_data,
        "risk_score": score,
        "risk_level": level,
        "reason": reason,
        "resilience_explanation": explanation
    }
