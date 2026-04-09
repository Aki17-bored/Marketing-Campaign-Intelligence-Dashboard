import urllib.request
import urllib.parse
from uuid import uuid4

boundary = uuid4().hex
file_path = "c:/Users/lenovo/Desktop/cro2/sample_campaigns.csv"

with open(file_path, 'rb') as f:
    file_data = f.read()

data = (
    b'--' + boundary.encode() + b'\r\n' +
    b'Content-Disposition: form-data; name="file"; filename="sample_campaigns.csv"\r\n' +
    b'Content-Type: text/csv\r\n\r\n' +
    file_data + b'\r\n' +
    b'--' + boundary.encode() + b'--\r\n'
)

req = urllib.request.Request(
    'http://localhost:8000/upload/campaigns',
    data=data,
    headers={
        'Content-Type': f'multipart/form-data; boundary={boundary}',
        'Content-Length': str(len(data))
    }
)

try:
    with urllib.request.urlopen(req) as response:
        print("Status:", response.status)
        print("Response:", response.read().decode())
except urllib.error.HTTPError as e:
    print("Error:", e.code)
    print("Response:", e.read().decode())
except Exception as e:
    print("Error:", e)
