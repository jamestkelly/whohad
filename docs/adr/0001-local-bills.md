# Keep bill calculation local and use Firebase for optional persistence

People need to split a bill with poor reception, and contributors should be able to run the editor without credentials. Use pure TypeScript for calculation and Firebase Auth and Firestore for optional account history, accepting the cost of managing concurrent document edits to gain client synchronisation. Enforce ownership through Security Rules and check permissions separately on trusted server paths.
