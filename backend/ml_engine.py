from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
    root_mean_squared_error,
)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline

from database import get_connection, utc_now

MODEL_PATH = Path(__file__).parent / "model_bundle.joblib"

FEATURE_COLUMNS = [
    "attendance",
    "study_hours",
    "assignments_completed",
    "previous_score",
    "lms_logins",
]

FEATURE_LABELS = {
    "attendance": "Attendance Rate (%)",
    "study_hours": "Weekly Study Hours",
    "assignments_completed": "Assignment Completion (%)",
    "previous_score": "Prior Term Score (%)",
    "lms_logins": "Weekly LMS Logins",
}

FEATURE_DESCRIPTIONS = {
    "attendance": "Consistent class attendance strongly correlates with concept retention and timely deadline awareness.",
    "study_hours": "Focused self-study hours per week directly drive mastery beyond classroom lectures.",
    "assignments_completed": "Regular formative submissions build problem-solving fluency and prevent grade drops.",
    "previous_score": "Prior academic baseline captures foundational readiness before the current term.",
    "lms_logins": "Frequent engagement with learning portal materials indicates steady pacing.",
}

EXCLUDED_LEAKAGE_COLUMNS = [
    "math_score",
    "science_score",
    "english_score",
    "cs_score",
    "history_score",
    "average_marks",
    "grade",
]


def train_models() -> dict[str, Any]:
    conn = get_connection()
    try:
        df = pd.read_sql_query("SELECT * FROM historical_records", conn)
    finally:
        conn.close()

    n_rows = len(df)
    if n_rows < 15:
        raise ValueError(
            f"Only {n_rows} historical record(s) found. At least 15 labeled records are required to train and split a model."
        )

    X = df[FEATURE_COLUMNS].apply(pd.to_numeric, errors="coerce")
    y_score = pd.to_numeric(df["final_score"], errors="coerce")
    y_risk = pd.to_numeric(df["at_risk"], errors="coerce").astype(int)

    synthetic_count = int((df["is_synthetic_demo"] == 1).sum())
    custom_count = int((df["is_synthetic_demo"] == 0).sum())
    if custom_count == 0:
        dataset_mode = "Synthetic Demonstration Cohort"
        is_demo_dataset = True
    elif synthetic_count == 0:
        dataset_mode = "Custom Institutional Cohort"
        is_demo_dataset = False
    else:
        dataset_mode = "Hybrid (Custom + Demonstration Cohort)"
        is_demo_dataset = False

    stratify_arg = y_risk if y_risk.nunique() > 1 and y_risk.value_counts().min() >= 5 else None

    # Split BEFORE any imputation or scaling to strictly prevent train/test data leakage
    X_train, X_test, y_score_train, y_score_test, y_risk_train, y_risk_test = train_test_split(
        X, y_score, y_risk, test_size=0.2, random_state=42, stratify=stratify_arg
    )

    reg_pipeline = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("model", RandomForestRegressor(n_estimators=60, max_depth=8, min_samples_leaf=2, random_state=42)),
        ]
    )
    reg_pipeline.fit(X_train, y_score_train)
    score_preds = reg_pipeline.predict(X_test)

    cls_pipeline = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            (
                "model",
                RandomForestClassifier(
                    n_estimators=60, max_depth=8, min_samples_leaf=2, class_weight="balanced", random_state=42
                ),
            ),
        ]
    )
    cls_pipeline.fit(X_train, y_risk_train)
    risk_preds = cls_pipeline.predict(X_test)

    cls_model = cls_pipeline.named_steps["model"]
    reg_model = reg_pipeline.named_steps["model"]

    if len(cls_model.classes_) > 1:
        risk_probs = cls_pipeline.predict_proba(X_test)[:, 1]
    else:
        only_cls = int(cls_model.classes_[0])
        risk_probs = np.full(len(X_test), float(only_cls))

    # Reliability check: warn clearly if dataset or held-out test split is small
    evaluation_warning = None
    if n_rows < 60 or len(X_test) < 12:
        evaluation_warning = (
            f"Small dataset notice: only {n_rows} total records ({len(X_test)} held-out test samples). "
            "Evaluation metrics may have high variance; upload 60+ labeled historical records for reliable evaluation."
        )
    elif y_risk_test.nunique() < 2:
        evaluation_warning = (
            "Held-out test split contains only one risk class; classification metrics such as ROC-AUC cannot be reliably evaluated."
        )

    cv_folds = min(3, len(X_train))
    cv_r2 = float(np.mean(cross_val_score(reg_pipeline, X_train, y_score_train, cv=cv_folds, scoring="r2")))
    cv_acc = float(np.mean(cross_val_score(cls_pipeline, X_train, y_risk_train, cv=cv_folds, scoring="accuracy")))

    roc_auc = None
    if y_risk_test.nunique() > 1:
        roc_auc = round(float(roc_auc_score(y_risk_test, risk_probs)), 4)

    cm = confusion_matrix(y_risk_test, risk_preds, labels=[0, 1]).tolist()

    reg_imp = reg_model.feature_importances_
    cls_imp = cls_model.feature_importances_
    combined_imp = 0.5 * reg_imp + 0.5 * cls_imp
    combined_imp = combined_imp / combined_imp.sum()

    feature_importances = []
    for col, imp, r_i, c_i in zip(FEATURE_COLUMNS, combined_imp, reg_imp, cls_imp):
        feature_importances.append(
            {
                "feature": col,
                "label": FEATURE_LABELS[col],
                "importance": round(float(imp * 100), 2),
                "regression_importance": round(float(r_i * 100), 2),
                "classification_importance": round(float(c_i * 100), 2),
                "description": FEATURE_DESCRIPTIONS[col],
            }
        )
    feature_importances.sort(key=lambda item: item["importance"], reverse=True)

    medians = {
        col: round(float(X_train[col].median()), 2) if X_train[col].notna().any() else 70.0
        for col in FEATURE_COLUMNS
    }

    metadata = {
        "trained_at": utc_now(),
        "model_type": "Scikit-learn Random Forest Pipeline (Median Imputer + Regressor/Classifier)",
        "dataset_mode": dataset_mode,
        "is_demo_dataset": is_demo_dataset,
        "evaluation_available": True,
        "evaluation_warning": evaluation_warning,
        "total_records": int(n_rows),
        "synthetic_records": synthetic_count,
        "custom_records": custom_count,
        "train_size": int(len(X_train)),
        "test_size": int(len(X_test)),
        "features_used": FEATURE_COLUMNS,
        "excluded_leakage_columns": EXCLUDED_LEAKAGE_COLUMNS,
        "cohort_medians": medians,
        "metrics": {
            "accuracy": round(float(accuracy_score(y_risk_test, risk_preds)) * 100, 2),
            "precision": round(float(precision_score(y_risk_test, risk_preds, zero_division=0)) * 100, 2),
            "recall": round(float(recall_score(y_risk_test, risk_preds, zero_division=0)) * 100, 2),
            "f1_score": round(float(f1_score(y_risk_test, risk_preds, zero_division=0)) * 100, 2),
            "roc_auc": round(roc_auc * 100, 2) if roc_auc is not None else None,
            "r2_score": round(float(r2_score(y_score_test, score_preds)), 4),
            "mae": round(float(mean_absolute_error(y_score_test, score_preds)), 2),
            "rmse": round(float(root_mean_squared_error(y_score_test, score_preds)), 2),
            "cv_accuracy": round(cv_acc * 100, 2),
            "cv_r2": round(cv_r2, 4),
            "confusion_matrix": cm,
        },
        "feature_importances": feature_importances,
    }

    joblib.dump({"regressor": reg_pipeline, "classifier": cls_pipeline, "metadata": metadata}, MODEL_PATH)
    return metadata


def load_or_train_bundle() -> dict[str, Any]:
    if MODEL_PATH.exists():
        try:
            bundle = joblib.load(MODEL_PATH)
            if "evaluation_available" in bundle.get("metadata", {}):
                return bundle
        except Exception:
            pass
    train_models()
    return joblib.load(MODEL_PATH)


def get_model_status() -> dict[str, Any]:
    bundle = load_or_train_bundle()
    return bundle["metadata"]


def predict_from_features(features: dict[str, float | None]) -> dict[str, Any]:
    bundle = load_or_train_bundle()
    regressor = bundle["regressor"]
    classifier = bundle["classifier"]
    metadata = bundle["metadata"]
    medians = metadata["cohort_medians"]

    row_df = pd.DataFrame([{col: features.get(col, np.nan) for col in FEATURE_COLUMNS}])
    pred_score = float(np.clip(regressor.predict(row_df)[0], 0, 100))

    cls_model = classifier.named_steps["model"] if hasattr(classifier, "named_steps") else classifier
    if len(cls_model.classes_) > 1:
        risk_prob = float(classifier.predict_proba(row_df)[0][1])
    else:
        risk_prob = float(cls_model.classes_[0])

    risk_pct = round(risk_prob * 100, 1)
    if risk_pct >= 65 or pred_score < 60:
        pred_risk = "High"
    elif risk_pct >= 35 or pred_score < 70:
        pred_risk = "Medium"
    else:
        pred_risk = "Low"

    drivers = []
    for imp_item in metadata["feature_importances"]:
        col = imp_item["feature"]
        raw_val = features.get(col)
        val = float(raw_val) if raw_val is not None else float(medians[col])
        med = float(medians[col])
        diff = round(val - med, 2)
        status = "Above Cohort Median" if diff >= 0 else "Below Cohort Median"
        drivers.append(
            {
                "feature": col,
                "label": imp_item["label"],
                "value": round(val, 1),
                "cohort_median": med,
                "delta": diff,
                "status": status,
                "weight_pct": imp_item["importance"],
            }
        )

    return {
        "predicted_score": round(pred_score, 1),
        "risk_probability": risk_pct,
        "predicted_risk_level": pred_risk,
        "dataset_mode": metadata["dataset_mode"],
        "is_demo_dataset": metadata["is_demo_dataset"],
        "top_drivers": drivers,
    }


def predict_all_students(students: list[dict[str, Any]]) -> list[dict[str, Any]]:
    if not students:
        return []
    bundle = load_or_train_bundle()
    regressor = bundle["regressor"]
    classifier = bundle["classifier"]
    metadata = bundle["metadata"]

    df = pd.DataFrame(
        [{col: s.get(col, np.nan) for col in FEATURE_COLUMNS} for s in students]
    )
    scores = np.clip(regressor.predict(df), 0, 100)
    cls_model = classifier.named_steps["model"] if hasattr(classifier, "named_steps") else classifier
    if len(cls_model.classes_) > 1:
        probs = classifier.predict_proba(df)[:, 1]
    else:
        probs = np.full(len(df), float(cls_model.classes_[0]))

    results = []
    for s, sc, pr in zip(students, scores, probs):
        risk_pct = round(float(pr) * 100, 1)
        pred_sc = round(float(sc), 1)
        if risk_pct >= 65 or pred_sc < 60:
            pred_risk = "High"
        elif risk_pct >= 35 or pred_sc < 70:
            pred_risk = "Medium"
        else:
            pred_risk = "Low"

        results.append(
            {
                "id": s["id"],
                "student_code": s["student_code"],
                "name": s["name"],
                "department": s["department"],
                "attendance": s["attendance"],
                "study_hours": s["study_hours"],
                "assignments_completed": s["assignments_completed"],
                "previous_score": s["previous_score"],
                "actual_average_marks": s["average_marks"],
                "actual_risk_level": s["risk_level"],
                "predicted_score": pred_sc,
                "risk_probability": risk_pct,
                "predicted_risk_level": pred_risk,
                "dataset_mode": metadata["dataset_mode"],
            }
        )
    results.sort(key=lambda x: x["risk_probability"], reverse=True)
    return results
