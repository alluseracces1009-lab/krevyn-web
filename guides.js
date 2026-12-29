'use strict';
const guides=[
  {
    "title": "Google sign-in with Supabase",
    "tags": "google oauth login signin redirect callback supabase authentication",
    "check": "Compare your configured callback and allowed site URL with the exact redirect used in the browser.",
    "url": "https://supabase.com/docs/guides/auth/social-login/auth-google"
  },
  {
    "title": "Row-level security in Supabase",
    "tags": "supabase rls database permissions policy access denied postgresql",
    "check": "Check the table grant and the row policy separately using a test member.",
    "url": "https://supabase.com/docs/guides/database/postgres/row-level-security"
  },
  {
    "title": "Authenticator codes in Supabase",
    "tags": "supabase mfa otp authenticator totp verification qr code",
    "check": "Check enrollment and challenge steps separately. Never share a setup key.",
    "url": "https://supabase.com/docs/guides/auth/auth-mfa/totp"
  },
  {
    "title": "Reading Python exceptions",
    "tags": "python error traceback exception debug bugs",
    "check": "Read the last exception line first. Reproduce it with the smallest failing input.",
    "url": "https://docs.python.org/3/tutorial/errors.html"
  },
  {
    "title": "Python environments and packages",
    "tags": "python module import pip venv dependency dependencies modulenotfounderror installation",
    "check": "Check which environment runs the program before installing packages.",
    "url": "https://docs.python.org/3/tutorial/venv.html"
  },
  {
    "title": "Browser cross-origin requests",
    "tags": "cors origin preflight headers browser blocked fetch web",
    "check": "Compare the browser origin and the response headers for the preflight request.",
    "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS"
  },
  {
    "title": "Responsive layouts",
    "tags": "web css layout responsive mobile design html frontend",
    "check": "Test the smallest screen first and identify the first element wider than the viewport.",
    "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design"
  },
  {
    "title": "Calling an API with JavaScript",
    "tags": "web javascript js fetch api response integration frontend",
    "check": "Test a single request and inspect the response status before parsing the body.",
    "url": "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch"
  },
  {
    "title": "Reading workflow logs",
    "tags": "github actions workflow logs deployment build automation ci",
    "check": "Find the first failed step and compare it with the last passing run.",
    "url": "https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs"
  },
  {
    "title": "Search visibility for beginners",
    "tags": "seo google search marketing traffic ranking content",
    "check": "Start with one page. Check its title, useful content and crawlability.",
    "url": "https://developers.google.com/search/docs/fundamentals/seo-starter-guide"
  },
  {
    "title": "Market research and competitor analysis",
    "tags": "business customers customer market research competitor marketing sales startup partnerships",
    "check": "Choose a customer segment and write three questions about how they solve the problem today.",
    "url": "https://www.sba.gov/business-guide/plan-your-business/market-research-competitive-analysis"
  },
  {
    "title": "Unit testing in Python",
    "tags": "python unittest testing tests test assertions qa",
    "check": "Write one failing example and one successful example for the same function.",
    "url": "https://docs.python.org/3/library/unittest.html"
  },
  {
    "title": "MiniLM sentence embeddings",
    "tags": "ai minilm embedding embeddings model semantic ranking similarity",
    "check": "Compare a known related pair of headlines and an unrelated pair before adjusting thresholds.",
    "url": "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2"
  },
  {
    "title": "Video editing with DaVinci Resolve",
    "tags": "editing video content davinci resolve creative",
    "check": "Try one exercise with a short clip before editing the full project.",
    "url": "https://www.blackmagicdesign.com/products/davinciresolve/training"
  },
  {
    "title": "Technical writing fundamentals",
    "tags": "communication writing documentation content copywriting",
    "check": "Identify the reader and write the one action they should be able to complete.",
    "url": "https://developers.google.com/tech-writing/one"
  },
  {
    "title": "Getting started with PostgreSQL",
    "tags": "sql postgresql postgres database query joins tables",
    "check": "Test your query against a small sample and check the expected row count.",
    "url": "https://www.postgresql.org/docs/current/tutorial.html"
  }
];
