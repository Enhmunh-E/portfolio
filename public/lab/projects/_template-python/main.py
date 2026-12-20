# Your Python runs in the browser via Pyodide.
# print() goes to the console box; `js` gives you the DOM.
from js import document

print("hello from python")

out = document.getElementById("app")
out.innerHTML = "<h1>Python made this <small>pyodide</small></h1>"

# Packages: list them in index.html → pyodide.loadPackage([...])
# e.g. numpy, pandas, matplotlib, scikit-learn are available.
