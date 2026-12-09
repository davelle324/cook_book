.PHONY: install run

install:
	cd backend && uv sync
	cd frontend && npm install
	@[ -f backend/.env ] || (cp backend/.env.example backend/.env && echo "Created backend/.env")

run:
	@trap 'kill 0' INT TERM; \
	cd $(CURDIR)/backend && uv run uvicorn main:app --reload --port 8000 & \
	cd $(CURDIR)/frontend && npm run dev & \
	echo "" && echo "Cookbook → http://localhost:5173  (Ctrl+C to stop)" && echo ""; \
	wait
