#!/bin/bash

# Create new feature branch and spec file
# Usage: create-new-feature.sh --json "{\"feature_name\": \"feature-name\", \"description\": \"feature description\"}"

set -euo pipefail

# Parse JSON arguments
JSON_ARGS="${1#--json }"
FEATURE_NAME=$(echo "$JSON_ARGS" | jq -r '.feature_name // "new-feature"')
DESCRIPTION=$(echo "$JSON_ARGS" | jq -r '.description // "New feature specification"')

# Sanitize feature name for branch
BRANCH_NAME="feature/$(echo "$FEATURE_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9]/-/g' | sed 's/--*/-/g' | sed 's/^-\|-$//g')"

# Create specs directory if it doesn't exist
SPECS_DIR="$(pwd)/specs"
mkdir -p "$SPECS_DIR"

# Generate spec file name
SPEC_FILE="$SPECS_DIR/${FEATURE_NAME,,}.spec.md"

# Initialize git if not already done
if [ ! -d .git ]; then
    git init
    git add .
    git commit -m "Initial commit with project constitution and templates"
fi

# Create and checkout new branch
git checkout -b "$BRANCH_NAME" 2>/dev/null || git checkout "$BRANCH_NAME"

# Create spec file with basic structure
cat > "$SPEC_FILE" << EOF
# Feature Specification: $FEATURE_NAME

**Version:** 1.0.0  
**Created:** $(date +%Y-%m-%d)  
**Last Updated:** $(date +%Y-%m-%d)  
**Status:** Draft

## Overview

### Purpose
$DESCRIPTION

### Scope
[To be defined]

### Success Criteria
[To be defined]

## Requirements

### Functional Requirements
[To be defined]

### Non-Functional Requirements
[To be defined]

### Constitution Alignment
This specification aligns with our core principles:
- **Quality First:** [To be defined]
- **User-Centric Design:** [To be defined]  
- **Security by Design:** [To be defined]
- **Performance Excellence:** [To be defined]
- **Maintainability:** [To be defined]

## Technical Design

### Architecture Overview
[To be defined]

### Components
[To be defined]

### Data Models
[To be defined]

### API Specifications
[To be defined]

## Implementation Considerations

### Dependencies
[To be defined]

### Constraints
[To be defined]

### Risk Assessment
[To be defined]

### Testing Strategy
[To be defined]

## Acceptance Criteria

### Definition of Done
[To be defined]

### Validation Methods
[To be defined]

## Documentation Requirements

### User Documentation
[To be defined]

### Developer Documentation  
[To be defined]

### API Documentation
[To be defined]

---

*This specification follows the Pagami-Bek project constitution and maintains alignment with all established principles.*
EOF

# Output JSON result
echo "{
  \"BRANCH_NAME\": \"$BRANCH_NAME\",
  \"SPEC_FILE\": \"$SPEC_FILE\",
  \"feature_name\": \"$FEATURE_NAME\",
  \"description\": \"$DESCRIPTION\",
  \"status\": \"ready_for_specification\"
}"