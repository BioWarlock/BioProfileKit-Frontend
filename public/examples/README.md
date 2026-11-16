Example datasets for the "Load example" button in the submit form.
See src/examples.ts for the list of expected files.

iedb_demo.tsv: random 2,000-row subset of iedb_sub.tsv (IEDB), created with
  python3 -c "import pandas as pd; pd.read_csv('iedb_sub.tsv', sep='\t', index_col=0).sample(n=2000, random_state=42).to_csv('public/examples/iedb_demo.tsv', sep='\t', index=False)"
