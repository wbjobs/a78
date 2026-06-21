import numpy as np
import json
import os
from pathlib import Path


def generate_circle(n_points=64, noise=0.03, random_seed=None):
    if random_seed is not None:
        np.random.seed(random_seed)
    theta = np.linspace(0, 2 * np.pi, n_points)
    radius = 1.0 + np.random.normal(0, noise, n_points)
    x = radius * np.cos(theta)
    y = radius * np.sin(theta)
    x = x + np.random.normal(0, noise, n_points)
    y = y + np.random.normal(0, noise, n_points)
    x_min, x_max = x.min(), x.max()
    y_min, y_max = y.min(), y.max()
    scale = max(x_max - x_min, y_max - y_min)
    x = (x - x_min) / scale
    y = (y - y_min) / scale
    return np.column_stack([x, y])


def generate_triangle(n_points=64, noise=0.03, random_seed=None):
    if random_seed is not None:
        np.random.seed(random_seed)
    vertices = np.array([[0.5, 0.0], [1.0, 0.87], [0.0, 0.87], [0.5, 0.0]])
    edges = []
    per_edge = n_points // 3
    for i in range(3):
        for t in np.linspace(0, 1, per_edge, endpoint=False):
            pt = vertices[i] * (1 - t) + vertices[i + 1] * t
            edges.append(pt)
    while len(edges) < n_points:
        edges.append(vertices[-2])
    points = np.array(edges[:n_points], dtype=np.float64)
    points += np.random.normal(0, noise, points.shape)
    x_min, x_max = points[:, 0].min(), points[:, 0].max()
    y_min, y_max = points[:, 1].min(), points[:, 1].max()
    scale = max(x_max - x_min, y_max - y_min)
    points[:, 0] = (points[:, 0] - x_min) / scale
    points[:, 1] = (points[:, 1] - y_min) / scale
    return points


def generate_random(n_points=64, noise=0.1, random_seed=None):
    if random_seed is not None:
        np.random.seed(random_seed)
    t = np.linspace(0, 1, n_points)
    x = np.cumsum(np.random.normal(0, noise, n_points))
    y = np.cumsum(np.random.normal(0, noise, n_points))
    x_min, x_max = x.min(), x.max()
    y_min, y_max = y.min(), y.max()
    scale = max(x_max - x_min, y_max - y_min) or 1
    x = (x - x_min) / scale
    y = (y - y_min) / scale
    return np.column_stack([x, y])


def collect_dataset(n_samples_per_class=500, output_dir="data"):
    os.makedirs(output_dir, exist_ok=True)
    classes = ["circle", "triangle", "unknown"]
    generators = [generate_circle, generate_triangle, generate_random]

    X, y = [], []
    for class_idx, (cls_name, gen_fn) in enumerate(zip(classes, generators)):
        for i in range(n_samples_per_class):
            traj = gen_fn(random_seed=class_idx * 10000 + i)
            X.append(traj)
            y.append(class_idx)
            sample_path = os.path.join(output_dir, f"{cls_name}_{i:04d}.json")
            with open(sample_path, "w") as f:
                json.dump(
                    {"label": cls_name, "points": traj.tolist()},
                    f,
                )

    X = np.array(X, dtype=np.float32)
    y = np.array(y, dtype=np.int32)
    np.save(os.path.join(output_dir, "X_train.npy"), X)
    np.save(os.path.join(output_dir, "y_train.npy"), y)
    print(f"Dataset saved: X={X.shape}, y={y.shape}")
    print(f"Classes: {classes}")
    return X, y, classes


if __name__ == "__main__":
    print("Collecting synthetic trajectory dataset...")
    X, y, classes = collect_dataset()
    print("Done. Run train_lstm.py next.")
