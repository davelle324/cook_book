.PHONY: install run test

install:
	cd backend && uv sync
	cd frontend && npm install
	@[ -f backend/.env ] || (cp backend/.env.example backend/.env && echo "Created backend/.env")
	@[ -f frontend/.env ] || (cp frontend/.env.example frontend/.env && echo "Created frontend/.env")

test:
	cd backend && uv run pytest -v

run:
	@trap 'kill 0' INT TERM; \
	cd $(CURDIR)/backend && uv run uvicorn main:app --reload --port 8000 & \
	cd $(CURDIR)/frontend && npm run dev & \
	echo "" && echo "Cookbook → http://localhost:5173  (Ctrl+C to stop)" && echo ""; \
	wait
