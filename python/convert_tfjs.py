import os
import tensorflowjs as tfjs
from tensorflow.keras import models


def convert_keras_to_tfjs(
    keras_model_path="models/gesture_lstm.h5",
    output_dir="../api/models/tfjs",
):
    os.makedirs(output_dir, exist_ok=True)
    model = models.load_model(keras_model_path)
    tfjs.converters.save_keras_model(model, output_dir)
    print(f"Model converted and saved to: {output_dir}")
    print("Files generated:")
    for f in os.listdir(output_dir):
        fpath = os.path.join(output_dir, f)
        size = os.path.getsize(fpath) / 1024
        print(f"  - {f} ({size:.1f} KB)")


if __name__ == "__main__":
    convert_keras_to_tfjs()
