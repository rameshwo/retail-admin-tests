Product API mutation configuration

Copy the verified request bodies captured from a disposable UAT product workflow to:
- product-create.payload.json
- product-update.payload.json

The create payload must contain the unique QA-AUTOMATION-${RUN_ID} marker. Configure the confirmed collection route, item route containing {id}, and response ID property in .env. Example files are documentation only and are not valid requests. Never include production data or credentials.
