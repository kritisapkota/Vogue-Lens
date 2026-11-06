# Licensed catalog manifest

`catalog.csv` is a template only. It contains no usable fashion image and does not grant any image rights.

Populate up to 10,000 records that you are licensed to display. Each row must contain a unique `source_name` + `external_source_id`, a direct HTTPS image URL, the original source URL, and licence metadata. `colors` is optional and uses `|` between values, for example `Black|Beige`.

Validate before importing:

```powershell
docker compose --profile catalog run --rm catalog-validate
```

Import validated records (idempotent by source and external ID):

```powershell
docker compose --profile catalog run --rm catalog-import
```

The importer stores only your supplied licensed catalog metadata. It never scrapes Pinterest and it never imports Pinterest API data.
