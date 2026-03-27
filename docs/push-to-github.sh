#!/bin/bash

# PUSH TEST EFFECTIVENESS ANALYZER TO GITHUB
# Usage: ./push-to-github.sh <path-to-outputs> <repo-directory>

set -e

OUTPUTS_PATH="${1:-.}"
REPO_PATH="${2:-.}"

echo "╔═════════════════════════════════════════════════════════════════╗"
echo "║     PUSHING TEST EFFECTIVENESS ANALYZER TO GITHUB              ║"
echo "╚═════════════════════════════════════════════════════════════════╝"
echo ""

# Check if outputs path exists
if [ ! -d "$OUTPUTS_PATH" ]; then
  echo "❌ Error: Outputs path not found: $OUTPUTS_PATH"
  exit 1
fi

# Check if repo path exists
if [ ! -d "$REPO_PATH" ]; then
  echo "❌ Error: Repository path not found: $REPO_PATH"
  exit 1
fi

cd "$REPO_PATH"

echo "📁 Repository: $(pwd)"
echo ""

# Check if it's a git repo
if [ ! -d .git ]; then
  echo "❌ Error: Not a git repository. Run: git clone <repo-url>"
  exit 1
fi

echo "✅ Git repository found"
echo ""

# Create directories
echo "📂 Creating directories..."
mkdir -p tools/test-effectiveness
mkdir -p docs
echo "✅ Directories created"
echo ""

# Copy files
echo "📋 Copying files..."

cp "$OUTPUTS_PATH/test-effectiveness-cli.js" tools/test-effectiveness/
echo "  ✅ test-effectiveness-cli.js"

cp "$OUTPUTS_PATH/_START-HERE.txt" .
echo "  ✅ _START-HERE.txt"

cp "$OUTPUTS_PATH/DEPLOY-CHECKLIST.txt" docs/
echo "  ✅ DEPLOY-CHECKLIST.txt"

cp "$OUTPUTS_PATH/INTELLIGENT-CLI-EXAMPLES.md" docs/
echo "  ✅ INTELLIGENT-CLI-EXAMPLES.md"

cp "$OUTPUTS_PATH/INTELLIGENT-CLI-GUIDE.md" docs/
echo "  ✅ INTELLIGENT-CLI-GUIDE.md"

cp "$OUTPUTS_PATH/FINAL-DELIVERY-SUMMARY.txt" docs/
echo "  ✅ FINAL-DELIVERY-SUMMARY.txt"

cp "$OUTPUTS_PATH/test-effectiveness-audit-skill.md" docs/
echo "  ✅ test-effectiveness-audit-skill.md"

cp "$OUTPUTS_PATH/MULTI-APP-SCORING-RUBRIC.md" docs/
echo "  ✅ MULTI-APP-SCORING-RUBRIC.md"

cp "$OUTPUTS_PATH/TEST-EFFECTIVENESS-QUICK-REF.md" docs/
echo "  ✅ TEST-EFFECTIVENESS-QUICK-REF.md"

echo ""

# Make tool executable
chmod +x tools/test-effectiveness/test-effectiveness-cli.js
echo "✅ Made tool executable"
echo ""

# Create/update .gitignore
if [ ! -f .gitignore ]; then
  cat > .gitignore << 'GITIGNORE'
reports/
coverage/
node_modules/
.DS_Store
*.log
GITIGNORE
  echo "✅ Created .gitignore"
else
  echo "✅ .gitignore already exists"
fi
echo ""

# Check git status
echo "📊 Git status:"
git status --short | head -20
echo ""

# Confirm before push
read -p "Ready to commit and push? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Cancelled"
  exit 1
fi

echo ""

# Add files
echo "📤 Adding files..."
git add .
echo "✅ Files staged"
echo ""

# Commit
echo "💬 Committing..."
git commit -m "Add intelligent test effectiveness analyzer with PR gating

Features:
- Intelligent app/lib detection
- Automatic dependency graph discovery  
- Per-entity analysis with dependencies
- PR gating integration
- Developer guidance system
- Multi-format reports (MD, JSON, HTML)

See _START-HERE.txt for quick setup and docs/ for complete documentation"

echo "✅ Committed"
echo ""

# Push
echo "🚀 Pushing to GitHub..."
git push origin $(git rev-parse --abbrev-ref HEAD)
echo "✅ Pushed!"
echo ""

echo "╔═════════════════════════════════════════════════════════════════╗"
echo "║                     ✅ SUCCESS!                                ║"
echo "╚═════════════════════════════════════════════════════════════════╝"
echo ""
echo "Your test effectiveness analyzer is now on GitHub!"
echo ""
echo "📍 Repository: https://github.com/rohanraj07/Unit-Test-Effectiveness-Analysis"
echo ""
echo "📖 Next steps:"
echo "   1. Copy tool to your monorepo: tools/test-effectiveness/"
echo "   2. Add npm scripts (see docs/INTELLIGENT-CLI-GUIDE.md)"
echo "   3. Run: npm run test:analyze"
echo ""
echo "Good luck! 🚀"
