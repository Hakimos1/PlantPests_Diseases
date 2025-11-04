#  🌿 Plant Pests & Diseases: Structured Knowledge Base

## 💡 1. Project Vision and Core Research Question
This project addresses the challenge of centralizing fragmented agricultural knowledge by developing a robust, structured knowledge base.

The Research Question Driving This Project:
"How can a structured knowledge base make information about plant pests and   diseases more accessible and useful for decision-making in agriculture?"

The core objective is to design and implement a robust and structured knowledge basis that combines a relational database, a Python backend, and a React frontend. By offering structured information, the project seeks to demonstrate how agricultural knowledge can be made more accessible and scalable for future use cases.

## 🎯 2. System Functionality and Goals
The system aims to provide efficient search and filtering mechanisms, helping users find relevant information quickly and intuitively.

Key System Components and Purpose:

- Intuitive Client Application: A responsive React frontend will be created to allow users to search and filter the knowledge base intuitively.
- Efficient Diagnosis Flow: The system is designed to enable users to move swiftly from the observed Symptom to the identified Pest/Disease and the final Measure (Treatment/Prevention).
- AI Integration Readiness: The Python backend is designed to optionally host an AI component to provide a basic image recognition function, allowing users to upload leaf photos and receive predictive suggestions. This serves as an experimental extension, demonstrating how AI could be integrated into future versions of the system.

## 🏗️ 3. Implemented 3-Layer Architecture

The application is built on a standard, modern 3-Layer Architecture to ensure security, maintainability, and scalability.

| Component        | Component           | Primary Purpose and Functionality  |
| ------------- |:-------------:| -----:|
| Frontend (UI)| React| Provides the intuitive, responsive user interface for searching, filtering, and data visualization. |
| Backend (API)      | Python / FastAPI      |   The secure API layer. Manages complex business logic (diagnosis queries), connects the Frontend  with the database, and provides the foundation for the optional AI component. |
| Database (DB) | PostgreSQL (via Docker)      |    The source of truth. Stores the highly-normalized relational data structure, which forms a consistent data foundation for decision-making. |


## 💾 4. Data Model: Consistency and Normalization

The reliability of the system relies on a thoughtfully designed, highly-normalized database schema implemented in PostgreSQL.

- PestOrDisease Consolidation: Pests and Diseases are stored in a single entity, allowing for a highly optimized SQL query to find the cause of any problem.
- Junction Tables: The model uses dedicated Junction Tables (e.g., PoDSymptomJunction) to resolve all Many-to-Many (N:M) relationships. This structure is critical for maintaining data integrity and preventing redundancy.
