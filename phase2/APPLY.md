# Apply Phase 2 (2 commands, from your MediGO1 clone, branch main at db4d2c5 or later)
git am phase2/phase2.patch      # keeps commit messages. If it conflicts with her changes: git am --abort, then copy files from phase2/files/ and merge by hand
git push origin main
# Touches her files: src/App.jsx (2 routes), src/components/ui.jsx (2 nav links), src/pages/Dashboard.jsx (1 import + 1 line). Tell her.
